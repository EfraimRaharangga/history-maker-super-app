<?php

declare(strict_types=1);

namespace App\Http\Controllers\Members;

use App\Actions\Auth\CreateAccountInvitationAction;
use App\Actions\Auth\CreatePasswordResetLinkAction;
use App\Actions\Media\CompressProfileAvatarAction;
use App\Enums\AppRole;
use App\Enums\MembershipChangeReason;
use App\Http\Controllers\Controller;
use App\Models\AccountInvitation;
use App\Models\EventAttendance;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\User;
use App\Models\Wilayah;
use App\Support\InstagramHandleNormalizer;
use App\Support\MemberCodeGenerator;
use App\Support\PhoneNormalizer;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Tiered Member Directory (`/members`):
 * - Head Depart FC: manages all Wilayah & Rayon members, FU Team, bootstrap flag, and promotes Leader Wilayah FC (requires former Rayon Leader).
 * - Leader Wilayah FC: manages all members within own Wilayah, transfers Rayon within own Wilayah, promotes/revokes Leader Rayon FC.
 * - Leader Rayon FC: manages Member FC & Participant within own Rayon (fellow leaders read-only).
 */
class MemberManagementController extends Controller
{
    private function scopeLevel(User $actor): string
    {
        if ($actor->isHeadDepartFc()) {
            return 'head';
        }
        if ($actor->canManageOwnWilayah()) {
            return 'wilayah';
        }

        return 'rayon';
    }

    private function canActorMutateTarget(User $actor, User $target): bool
    {
        if ($actor->id === $target->id) {
            return false;
        }

        $target->loadMissing('roles');
        $level = $this->scopeLevel($actor);

        if ($level === 'head') {
            return ! $target->isHeadDepartFc();
        }

        if ($level === 'wilayah') {
            if ($target->wilayah_id !== $actor->wilayah_id) {
                return false;
            }

            return ! $target->isHeadDepartFc() && ! $target->isLeaderWilayahFc();
        }

        // Rayon leader
        if ($target->family_care_id !== $actor->family_care_id) {
            return false;
        }

        return ! $target->isHeadDepartFc()
            && ! $target->isLeaderWilayahFc()
            && ! $target->isLeaderRayonFc();
    }

    private function canActorResetPassword(User $actor, User $target): bool
    {
        if (! $this->canActorMutateTarget($actor, $target) || empty($target->password)) {
            return false;
        }

        return $target->isMemberFc()
            || $target->isLeaderRayonFc()
            || $target->isLeaderWilayahFc()
            || $target->isFuTeam();
    }

    private function canActorRegenerateActivation(User $actor, User $target): bool
    {
        return $this->canActorMutateTarget($actor, $target)
            && $target->is_active
            && $target->isPendingActivation();
    }

    public function index(Request $request): Response
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);

        $level = $this->scopeLevel($actor);

        $wilayahFilter = (string) $request->query('wilayah_id', 'all');
        $rayonFilter = (string) $request->query('family_care_id', 'all');
        $roleFilter = (string) $request->query('role', 'all');
        $statusFilter = (string) $request->query('status', 'all');
        $searchFilter = trim((string) $request->query('search', ''));

        $scopeBase = static function (Builder $q) use ($level, $actor): void {
            if ($level === 'wilayah') {
                $q->forWilayah((string) $actor->wilayah_id);
            } elseif ($level === 'rayon') {
                $q->forFamilyCare((string) $actor->family_care_id);
            }
        };

        // SQL Summary KPIs (zero full-table PHP loading)
        $summaryQuery = User::query();
        $scopeBase($summaryQuery);

        $summary = [
            'total' => (clone $summaryQuery)->count(),
            'leader_wilayah' => (clone $summaryQuery)->withAnyAppRole([AppRole::LeaderWilayahFc->value])->distinct('users.id')->count('users.id'),
            'leader_rayon' => (clone $summaryQuery)->withAnyAppRole([AppRole::LeaderRayonFc->value])->distinct('users.id')->count('users.id'),
            'members' => (clone $summaryQuery)
                ->withAnyAppRole([AppRole::MemberFc->value])
                ->whereDoesntHave('roles', static fn (Builder $rq) => $rq->whereIn('name', [
                    AppRole::HeadDepartFc->value,
                    AppRole::LeaderWilayahFc->value,
                    AppRole::LeaderRayonFc->value,
                ]))
                ->distinct('users.id')
                ->count('users.id'),
            'participants' => (clone $summaryQuery)
                ->withAnyAppRole([AppRole::Participant->value])
                ->whereDoesntHave('roles', static fn (Builder $rq) => $rq->whereIn('name', [
                    AppRole::HeadDepartFc->value,
                    AppRole::LeaderWilayahFc->value,
                    AppRole::LeaderRayonFc->value,
                    AppRole::MemberFc->value,
                ]))
                ->distinct('users.id')
                ->count('users.id'),
            'fu_team' => (clone $summaryQuery)->withAnyAppRole([AppRole::FuTeam->value])->distinct('users.id')->count('users.id'),
            'active' => (clone $summaryQuery)->where('is_active', true)->count(),
        ];

        $listQuery = User::query()->with(['roles', 'wilayah', 'familyCare', 'membershipHistories']);
        $scopeBase($listQuery);

        if ($level === 'head' && $wilayahFilter !== 'all' && Str::isUuid($wilayahFilter)) {
            $listQuery->where('users.wilayah_id', $wilayahFilter);
        }
        if (($level === 'head' || $level === 'wilayah') && $rayonFilter !== 'all' && Str::isUuid($rayonFilter)) {
            $listQuery->where('users.family_care_id', $rayonFilter);
        }

        // Safely parse role filter using tryFrom (prevents HTTP 500 on invalid query values)
        $parsedRole = $roleFilter !== 'all' ? AppRole::tryFrom($roleFilter) : null;
        if ($parsedRole !== null) {
            $listQuery->whereHas('roles', static fn (Builder $rq) => $rq->where('name', $parsedRole->value));
        }

        if ($statusFilter === 'active') {
            $listQuery->where('users.is_active', true);
        } elseif ($statusFilter === 'inactive') {
            $listQuery->where('users.is_active', false);
        } elseif ($statusFilter === 'whitelisted') {
            $listQuery->where('users.is_whitelisted', true);
        } elseif ($statusFilter === 'pending_activation') {
            $listQuery->whereNull('users.password')
                ->where('users.is_whitelisted', true)
                ->where('users.is_active', true);
        }

        if ($searchFilter !== '') {
            $like = "%{$searchFilter}%";
            $listQuery->where(static function (Builder $sq) use ($like): void {
                $sq->where('users.name', 'like', $like)
                    ->orWhere('users.member_code', 'like', $like)
                    ->orWhere('users.phone', 'like', $like)
                    ->orWhere('users.email', 'like', $like)
                    ->orWhereHas('wilayah', static fn (Builder $wq) => $wq->where('name', 'like', $like))
                    ->orWhereHas('familyCare', static fn (Builder $fq) => $fq->where('name', 'like', $like));
            });
        }

        // Portable ANSI SQL ordering by highest role tier, then alphabetical name
        $tierOrderSql = "CASE
            WHEN EXISTS (SELECT 1 FROM model_has_roles mhr JOIN roles r ON r.id = mhr.role_id WHERE mhr.model_id = users.id AND r.name = 'head_depart_fc') THEN 1
            WHEN EXISTS (SELECT 1 FROM model_has_roles mhr JOIN roles r ON r.id = mhr.role_id WHERE mhr.model_id = users.id AND r.name = 'leader_wilayah_fc') THEN 2
            WHEN EXISTS (SELECT 1 FROM model_has_roles mhr JOIN roles r ON r.id = mhr.role_id WHERE mhr.model_id = users.id AND r.name = 'leader_rayon_fc') THEN 3
            WHEN EXISTS (SELECT 1 FROM model_has_roles mhr JOIN roles r ON r.id = mhr.role_id WHERE mhr.model_id = users.id AND r.name = 'member_fc') THEN 4
            WHEN EXISTS (SELECT 1 FROM model_has_roles mhr JOIN roles r ON r.id = mhr.role_id WHERE mhr.model_id = users.id AND r.name = 'fu_team') THEN 5
            ELSE 6
        END";

        $paginator = $listQuery
            ->orderByRaw($tierOrderSql)
            ->orderBy('users.name')
            ->paginate(25)
            ->withQueryString();

        $members = collect($paginator->items())
            ->map(function (User $u) use ($actor): array {
                $primary = $u->fcTierRole();
                $canEdit = $this->canActorMutateTarget($actor, $u);
                $canReset = $this->canActorResetPassword($actor, $u);
                $isPendingActivation = $u->isPendingActivation();
                $canRegenerate = $this->canActorRegenerateActivation($actor, $u);

                return [
                    'id' => $u->id,
                    'member_code' => $u->member_code,
                    'name' => $u->name,
                    'phone' => $u->phone,
                    'whatsapp_url' => PhoneNormalizer::toWhatsAppUrl($u->phone),
                    'email' => $u->email,
                    'instagram_handle' => $u->instagram_handle,
                    'instagram_url' => $u->instagramUrl(),
                    'district' => $u->district,
                    'sub_district' => $u->sub_district,
                    'address' => $u->address,
                    'formatted_address' => $u->formattedAddress(),
                    'google_maps_url' => $u->googleMapsUrl(),
                    'birth_date' => $u->birth_date?->toDateString(),
                    'birth_date_formatted' => $u->birth_date?->translatedFormat('d M Y'),
                    'joined_at' => $u->joined_at?->toDateString(),
                    'joined_at_formatted' => $u->effectiveJoinedAt()->translatedFormat('d M Y'),
                    'wilayah_id' => $u->wilayah_id,
                    'wilayah_name' => $u->wilayah?->name,
                    'family_care_id' => $u->family_care_id,
                    'family_care_name' => $u->familyCare?->name,
                    'primary_role' => $primary->value,
                    'primary_role_label' => $primary->label(),
                    'roles' => $u->formattedRoles(),
                    'is_fu_team' => $u->isFuTeam(),
                    'is_leader_rayon_fc' => $u->isLeaderRayonFc(),
                    'has_served_as_rayon_leader' => (bool) $u->has_served_as_rayon_leader,
                    'is_leadership' => $u->isHeadDepartFc() || $u->isLeaderWilayahFc() || $u->isLeaderRayonFc(),
                    'is_whitelisted' => $u->is_whitelisted,
                    'is_active' => $u->is_active,
                    'has_password' => ! empty($u->password),
                    'is_pending_activation' => $isPendingActivation,
                    'can_edit' => $canEdit,
                    'can_reset_password' => $canReset,
                    'can_regenerate_activation' => $canRegenerate,
                ];
            })
            ->values()
            ->all();

        $manageableRoles = match ($level) {
            'head' => [
                ['value' => AppRole::LeaderWilayahFc->value, 'label' => AppRole::LeaderWilayahFc->label()],
                ['value' => AppRole::LeaderRayonFc->value, 'label' => AppRole::LeaderRayonFc->label()],
                ['value' => AppRole::MemberFc->value, 'label' => AppRole::MemberFc->label()],
                ['value' => AppRole::Participant->value, 'label' => AppRole::Participant->label()],
                ['value' => AppRole::FuTeam->value, 'label' => AppRole::FuTeam->label()],
            ],
            'wilayah' => [
                ['value' => AppRole::LeaderRayonFc->value, 'label' => AppRole::LeaderRayonFc->label()],
                ['value' => AppRole::MemberFc->value, 'label' => AppRole::MemberFc->label()],
                ['value' => AppRole::Participant->value, 'label' => AppRole::Participant->label()],
            ],
            default => [
                ['value' => AppRole::MemberFc->value, 'label' => AppRole::MemberFc->label()],
                ['value' => AppRole::Participant->value, 'label' => AppRole::Participant->label()],
            ],
        };

        $wilayahOptions = $level === 'head'
            ? Wilayah::query()->orderBy('code')->get()->map(static fn (Wilayah $w): array => [
                'id' => $w->id,
                'code' => $w->code,
                'name' => $w->name,
            ])->all()
            : [];

        $rayonOptions = match ($level) {
            'head' => FamilyCare::query()->orderBy('code')->get()->map(static fn (FamilyCare $r): array => [
                'id' => $r->id,
                'wilayah_id' => $r->wilayah_id,
                'code' => $r->code,
                'name' => $r->name,
            ])->all(),
            'wilayah' => FamilyCare::query()->forWilayah((string) $actor->wilayah_id)->orderBy('code')->get()->map(static fn (FamilyCare $r): array => [
                'id' => $r->id,
                'wilayah_id' => $r->wilayah_id,
                'code' => $r->code,
                'name' => $r->name,
            ])->all(),
            default => [],
        };

        $contextLabel = match ($level) {
            'head' => 'Seluruh Wilayah & Rayon',
            'wilayah' => $actor->wilayah?->name ?? 'Wilayah FC',
            default => $actor->familyCare?->name ?? 'Rayon FC',
        };

        $actor->loadMissing(['wilayah', 'familyCare.wilayah']);

        return Inertia::render('Members/Index', [
            'contextLabel' => $contextLabel,
            'actorWilayahName' => $actor->wilayah?->name ?? $actor->familyCare?->wilayah?->name,
            'actorRayonName' => $actor->familyCare?->name,
            'scopeLevel' => $level,
            'members' => $members,
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'prev_page_url' => $paginator->previousPageUrl(),
                'next_page_url' => $paginator->nextPageUrl(),
            ],
            'summary' => $summary,
            'manageableRoles' => $manageableRoles,
            'wilayahOptions' => $wilayahOptions,
            'rayonOptions' => $rayonOptions,
            'filters' => [
                'wilayah_id' => $wilayahFilter,
                'family_care_id' => $rayonFilter,
                'role' => $parsedRole?->value ?? 'all',
                'status' => $statusFilter,
                'search' => $searchFilter,
            ],
        ]);
    }

    public function store(Request $request, CreateAccountInvitationAction $invitationAction): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        $level = $this->scopeLevel($actor);

        $request->merge([
            'phone' => PhoneNormalizer::normalize($request->input('phone')),
            'member_code' => MemberCodeGenerator::normalize($request->input('member_code')),
        ]);

        $allowedRoles = match ($level) {
            'head' => [AppRole::LeaderWilayahFc->value, AppRole::LeaderRayonFc->value, AppRole::MemberFc->value, AppRole::Participant->value, AppRole::FuTeam->value],
            'wilayah' => [AppRole::LeaderRayonFc->value, AppRole::MemberFc->value, AppRole::Participant->value],
            default => [AppRole::MemberFc->value, AppRole::Participant->value],
        };

        $roleValue = (string) $request->input('role', AppRole::MemberFc->value);
        $isParticipant = $roleValue === AppRole::Participant->value;

        $requiresRayon = $level !== 'rayon'
            && in_array($roleValue, [AppRole::LeaderRayonFc->value, AppRole::MemberFc->value], true);
        $requiresWilayah = $level === 'head'
            && $roleValue === AppRole::LeaderWilayahFc->value
            && ! $request->filled('family_care_id');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'role' => ['required', 'string', Rule::in($allowedRoles)],
            'wilayah_id' => [$requiresWilayah ? 'required' : 'nullable', 'uuid', 'exists:wilayahs,id'],
            'family_care_id' => [$requiresRayon ? 'required' : 'nullable', 'uuid', 'exists:family_cares,id'],
            'member_code' => ['nullable', 'string', 'max:32', Rule::unique('users', 'member_code')],
            'phone' => [$isParticipant ? 'nullable' : 'required', 'string', 'max:24', Rule::unique('users', 'phone')],
            'email' => ['nullable', 'email', 'max:160', Rule::unique('users', 'email')],
            'instagram_handle' => [
                'nullable',
                'string',
                'max:120',
                static function (string $attribute, mixed $value, \Closure $fail): void {
                    $normalized = InstagramHandleNormalizer::normalize(is_string($value) ? $value : null);
                    if ($normalized !== null && ! InstagramHandleNormalizer::isValid($normalized)) {
                        $fail('Username Instagram hanya boleh berisi huruf, angka, titik (.), atau garis bawah (_), maksimal 30 karakter.');
                    }
                },
            ],
            'district' => ['nullable', 'string', 'max:80'],
            'sub_district' => ['nullable', 'string', 'max:80'],
            'address' => ['nullable', 'string', 'max:500'],
            'birth_date' => ['nullable', 'date', 'before_or_equal:today'],
            'joined_at' => ['nullable', 'date'],
            'password' => ['nullable', Password::min(8)],
            'has_served_as_rayon_leader' => ['nullable', 'boolean'],
            'also_leader_rayon_fc' => ['nullable', 'boolean'],
            'is_fu_team' => ['nullable', 'boolean'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'phone.unique' => 'No. HP ini sudah terdaftar. Jika orang tersebut sudah tercatat sebagai Participant, edit datanya dan promosikan perannya.',
            'wilayah_id.required' => 'Pilih Wilayah FC untuk peran Leader Wilayah FC.',
            'family_care_id.required' => 'Pilih Rayon FC untuk peran Member FC atau Leader Rayon FC.',
        ]);

        // Resolve target wilayah & rayon according to actor scope
        if ($level === 'head') {
            $targetRayon = ! empty($validated['family_care_id'])
                ? FamilyCare::query()->findOrFail((string) $validated['family_care_id'])
                : null;
            $targetWilayahId = $targetRayon?->wilayah_id ?? ($validated['wilayah_id'] ?? null);
            $targetRayonId = $targetRayon?->id;
        } elseif ($level === 'wilayah') {
            $targetWilayahId = (string) $actor->wilayah_id;
            $targetRayon = ! empty($validated['family_care_id'])
                ? FamilyCare::query()->forWilayah($targetWilayahId)->findOrFail((string) $validated['family_care_id'])
                : null;
            $targetRayonId = $targetRayon?->id;
        } else {
            $targetRayon = FamilyCare::query()->findOrFail((string) $actor->family_care_id);
            $targetWilayahId = $targetRayon->wilayah_id;
            $targetRayonId = $targetRayon->id;
        }

        $alsoRayonLeader = $roleValue === AppRole::LeaderWilayahFc->value
            && $targetRayonId !== null
            && $request->boolean('also_leader_rayon_fc');

        $hasServedFlag = ($level === 'head' && $roleValue === AppRole::LeaderWilayahFc->value)
            ? ($request->boolean('has_served_as_rayon_leader') || $alsoRayonLeader)
            : $alsoRayonLeader;

        if ($roleValue === AppRole::LeaderWilayahFc->value && ! $hasServedFlag) {
            return redirect()->back()->withErrors([
                'has_served_as_rayon_leader' => 'Konfirmasi bahwa anggota pernah menjabat sebagai Leader Rayon FC sebelum diangkat menjadi Leader Wilayah FC.',
            ]);
        }

        $joinedAt = ! empty($validated['joined_at']) ? (string) $validated['joined_at'] : now()->toDateString();
        $isOfficial = ! $isParticipant && $roleValue !== AppRole::FuTeam->value;
        $isActive = $request->has('is_active') ? (bool) ($validated['is_active'] ?? true) : true;

        $user = User::query()->create([
            'wilayah_id' => $targetWilayahId,
            'family_care_id' => $targetRayonId,
            'member_code' => $validated['member_code'] ?: MemberCodeGenerator::generate(),
            'name' => trim((string) $validated['name']),
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'instagram_handle' => InstagramHandleNormalizer::normalize($validated['instagram_handle'] ?? null),
            'district' => isset($validated['district']) && trim((string) $validated['district']) !== '' ? trim((string) $validated['district']) : null,
            'sub_district' => isset($validated['sub_district']) && trim((string) $validated['sub_district']) !== '' ? trim((string) $validated['sub_district']) : null,
            'address' => isset($validated['address']) && trim((string) $validated['address']) !== '' ? trim((string) $validated['address']) : null,
            'birth_date' => ! empty($validated['birth_date']) ? $validated['birth_date'] : null,
            'joined_at' => $joinedAt,
            'became_member_at' => $isOfficial ? $joinedAt : null,
            'has_served_as_rayon_leader' => $hasServedFlag || $roleValue === AppRole::LeaderRayonFc->value,
            'password' => ! $isParticipant && ! empty($validated['password']) ? Hash::make((string) $validated['password']) : null,
            'is_whitelisted' => ! $isParticipant,
            'is_active' => $isActive,
        ]);

        $roles = [$roleValue];
        if ($alsoRayonLeader && ! in_array(AppRole::LeaderRayonFc->value, $roles, true)) {
            $roles[] = AppRole::LeaderRayonFc->value;
        }
        if ($level === 'head' && $request->boolean('is_fu_team') && ! in_array(AppRole::FuTeam->value, $roles, true)) {
            $roles[] = AppRole::FuTeam->value;
        }
        $user->syncRoles($roles);

        FamilyCareMembershipHistory::query()->create([
            'user_id' => $user->id,
            'wilayah_id' => $targetWilayahId,
            'family_care_id' => $targetRayonId,
            'from_role' => null,
            'to_role' => $roleValue,
            'reason' => MembershipChangeReason::Joined,
            'effective_date' => $joinedAt,
            'changed_by' => $actor->id,
        ]);

        $redirect = redirect()
            ->route('members.index')
            ->with('status', "Anggota \"{$user->name}\" ({$user->member_code}) berhasil ditambahkan.");

        if (! $isParticipant && empty($user->password) && $user->is_active) {
            $redirect->with('activation_invite', $invitationAction->execute($user, $actor));
        }

        return $redirect;
    }

    public function update(
        Request $request,
        User $member,
        CreateAccountInvitationAction $invitationAction
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        abort_unless($this->canActorMutateTarget($actor, $member), 403, 'Anda tidak memiliki izin mengubah akun ini.');

        $member->loadMissing('roles');
        $level = $this->scopeLevel($actor);

        $request->merge([
            'phone' => PhoneNormalizer::normalize($request->input('phone')),
            'member_code' => MemberCodeGenerator::normalize($request->input('member_code')),
        ]);

        $allowedRoles = match ($level) {
            'head' => [AppRole::LeaderWilayahFc->value, AppRole::LeaderRayonFc->value, AppRole::MemberFc->value, AppRole::Participant->value, AppRole::FuTeam->value],
            'wilayah' => [AppRole::LeaderRayonFc->value, AppRole::MemberFc->value, AppRole::Participant->value],
            default => [AppRole::MemberFc->value, AppRole::Participant->value],
        };

        $roleValue = (string) $request->input('role', $member->fcTierRole()->value);
        $isParticipant = $roleValue === AppRole::Participant->value;

        $requiresRayon = $level !== 'rayon'
            && in_array($roleValue, [AppRole::LeaderRayonFc->value, AppRole::MemberFc->value], true)
            && $request->has('family_care_id');
        $requiresWilayah = $level === 'head'
            && $roleValue === AppRole::LeaderWilayahFc->value
            && $request->has('wilayah_id')
            && ! $request->filled('family_care_id')
            && $member->wilayah_id === null;

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'role' => ['required', 'string', Rule::in($allowedRoles)],
            'wilayah_id' => [$requiresWilayah ? 'required' : 'nullable', 'uuid', 'exists:wilayahs,id'],
            'family_care_id' => [$requiresRayon ? 'required' : 'nullable', 'uuid', 'exists:family_cares,id'],
            'member_code' => ['nullable', 'string', 'max:32', Rule::unique('users', 'member_code')->ignore($member->id)],
            'phone' => [$isParticipant ? 'nullable' : 'required', 'string', 'max:24', Rule::unique('users', 'phone')->ignore($member->id)],
            'joined_at' => ['nullable', 'date'],
            'has_served_as_rayon_leader' => ['nullable', 'boolean'],
            'also_leader_rayon_fc' => ['nullable', 'boolean'],
            'is_fu_team' => ['nullable', 'boolean'],
            'is_active' => ['required', 'boolean'],
        ], [
            'wilayah_id.required' => 'Pilih Wilayah FC untuk peran Leader Wilayah FC.',
            'family_care_id.required' => 'Pilih Rayon FC untuk peran Member FC atau Leader Rayon FC.',
        ]);

        if ($level === 'head') {
            $targetRayon = ! empty($validated['family_care_id'])
                ? FamilyCare::query()->findOrFail((string) $validated['family_care_id'])
                : ($request->has('family_care_id') ? null : $member->familyCare);
            $targetWilayahId = $targetRayon?->wilayah_id ?? ($validated['wilayah_id'] ?? $member->wilayah_id);
            $targetRayonId = $targetRayon?->id;
        } elseif ($level === 'wilayah') {
            $targetWilayahId = (string) $actor->wilayah_id;
            $targetRayon = ! empty($validated['family_care_id'])
                ? FamilyCare::query()->forWilayah($targetWilayahId)->findOrFail((string) $validated['family_care_id'])
                : ($request->has('family_care_id') ? null : $member->familyCare);
            $targetRayonId = $targetRayon?->id;
        } else {
            $targetWilayahId = $member->wilayah_id;
            $targetRayonId = $member->family_care_id;
        }

        // Guard against clearing required Rayon/Wilayah assignment
        if (in_array($roleValue, [AppRole::LeaderRayonFc->value, AppRole::MemberFc->value], true) && $targetRayonId === null) {
            return redirect()->back()->withErrors([
                'family_care_id' => 'Pilih Rayon FC untuk peran Member FC atau Leader Rayon FC.',
            ]);
        }
        if ($roleValue === AppRole::LeaderWilayahFc->value && $targetWilayahId === null) {
            return redirect()->back()->withErrors([
                'wilayah_id' => 'Pilih Wilayah FC untuk peran Leader Wilayah FC.',
            ]);
        }

        $nextRoles = [$roleValue];
        if ($roleValue === AppRole::LeaderWilayahFc->value && $targetRayonId !== null) {
            $keepRayonLeader = $request->has('also_leader_rayon_fc')
                ? $request->boolean('also_leader_rayon_fc')
                : $member->isLeaderRayonFc();

            if ($keepRayonLeader && ! in_array(AppRole::LeaderRayonFc->value, $nextRoles, true)) {
                $nextRoles[] = AppRole::LeaderRayonFc->value;
            }
        }

        if ($level === 'head') {
            $keepFu = $request->has('is_fu_team')
                ? $request->boolean('is_fu_team')
                : $member->isFuTeam();
            if ($keepFu && ! in_array(AppRole::FuTeam->value, $nextRoles, true)) {
                $nextRoles[] = AppRole::FuTeam->value;
            }
        } elseif ($member->isFuTeam() && ! in_array(AppRole::FuTeam->value, $nextRoles, true)) {
            $nextRoles[] = AppRole::FuTeam->value;
        }

        // Allow Head to toggle bootstrap has_served_as_rayon_leader flag off when not actively serving as Leader Rayon FC
        $isActivelyRayonLeader = in_array(AppRole::LeaderRayonFc->value, $nextRoles, true);
        $hasRayonHistory = $member->membershipHistories()
            ->where('to_role', AppRole::LeaderRayonFc->value)
            ->exists();

        $willHaveServedColumn = $isActivelyRayonLeader
            || ($level === 'head' && $request->has('has_served_as_rayon_leader')
                ? $request->boolean('has_served_as_rayon_leader')
                : (bool) $member->has_served_as_rayon_leader);

        $isEligibleForWilayah = $willHaveServedColumn || $hasRayonHistory;

        if ($roleValue === AppRole::LeaderWilayahFc->value && ! $isEligibleForWilayah) {
            return redirect()->back()->withErrors([
                'role' => 'Hanya anggota yang pernah atau sedang menjabat sebagai Leader Rayon FC yang dapat dipromosikan menjadi Leader Wilayah FC.',
            ]);
        }

        $previousRole = $member->fcTierRole()->value;
        $previousRayonId = $member->family_care_id;

        $payload = [
            'wilayah_id' => $targetWilayahId,
            'family_care_id' => $targetRayonId,
            'member_code' => $validated['member_code'] ?: $member->member_code,
            'name' => trim((string) $validated['name']),
            'phone' => $validated['phone'] ?? null,
            'joined_at' => ! empty($validated['joined_at']) ? $validated['joined_at'] : $member->joined_at,
            'has_served_as_rayon_leader' => $willHaveServedColumn,
            'is_whitelisted' => ! $isParticipant,
            'is_active' => (bool) $validated['is_active'],
        ];

        if (! $isParticipant && $roleValue !== AppRole::FuTeam->value && $member->became_member_at === null) {
            $payload['became_member_at'] = now()->toDateString();
        }

        $wasWhitelisted = (bool) $member->is_whitelisted;
        $member->forceFill($payload)->save();
        $member->syncRoles($nextRoles);

        $wasPending = $previousRole === AppRole::Participant->value || ! $wasWhitelisted;
        $shouldIssueInvite = ! $isParticipant
            && empty($member->password)
            && $member->is_active
            && ($wasPending || $previousRole !== $roleValue);

        if ($isParticipant || ! $member->is_active) {
            AccountInvitation::query()
                ->where('user_id', $member->id)
                ->whereNull('used_at')
                ->delete();
        }

        if ($previousRole !== $roleValue || $previousRayonId !== $targetRayonId) {
            $reason = match (true) {
                $roleValue === AppRole::LeaderRayonFc->value && $previousRole !== AppRole::LeaderRayonFc->value => MembershipChangeReason::LeaderAssigned,
                $roleValue === AppRole::LeaderWilayahFc->value && $previousRole !== AppRole::LeaderWilayahFc->value => MembershipChangeReason::LeaderAssigned,
                $previousRayonId !== $targetRayonId && $previousRole === $roleValue => MembershipChangeReason::Transferred,
                default => MembershipChangeReason::Promoted,
            };

            FamilyCareMembershipHistory::query()->create([
                'user_id' => $member->id,
                'wilayah_id' => $targetWilayahId,
                'family_care_id' => $targetRayonId,
                'from_role' => $previousRole,
                'to_role' => $roleValue,
                'reason' => $reason,
                'effective_date' => now()->toDateString(),
                'changed_by' => $actor->id,
            ]);
        }

        $referer = $request->headers->get('referer');

        $redirect = redirect()
            ->to($referer ?: route('members.index'))
            ->with('status', "Data \"{$member->name}\" berhasil diperbarui.");

        if ($shouldIssueInvite) {
            $redirect->with('activation_invite', $invitationAction->execute($member->fresh(['roles', 'wilayah', 'familyCare']) ?? $member, $actor));
        }

        return $redirect;
    }

    public function promote(
        Request $request,
        User $member,
        CreateAccountInvitationAction $invitationAction
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        abort_unless($this->canActorMutateTarget($actor, $member), 403, 'Anda tidak memiliki izin mempromosikan akun ini.');

        $member->loadMissing(['roles', 'wilayah', 'familyCare']);
        abort_unless(
            $member->fcTierRole() === AppRole::Participant,
            403,
            'Hanya akun dengan peran Participant yang dapat dipromosikan melalui aksi ini.'
        );

        if ($member->family_care_id === null) {
            throw ValidationException::withMessages([
                'family_care_id' => 'Pilih Rayon FC terlebih dahulu melalui menu Edit Anggota sebelum mempromosikan ke Member FC.',
            ]);
        }

        $normalizedInput = PhoneNormalizer::normalize($request->input('phone'));
        $effectivePhone = $normalizedInput ?? $member->phone;
        $request->merge(['phone' => $effectivePhone]);

        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:24', Rule::unique('users', 'phone')->ignore($member->id)],
        ], [
            'phone.required' => 'Nomor WhatsApp wajib diisi untuk menjadi Member FC.',
            'phone.unique' => 'Nomor WhatsApp ini sudah terdaftar pada akun lain.',
        ]);

        DB::transaction(function () use ($member, $actor, $validated): void {
            $nextRoles = [AppRole::MemberFc->value];
            if ($member->isFuTeam()) {
                $nextRoles[] = AppRole::FuTeam->value;
            }

            $member->forceFill([
                'phone' => $validated['phone'],
                'is_active' => true,
                'is_whitelisted' => true,
                'became_member_at' => $member->became_member_at ?? now()->toDateString(),
            ])->save();

            $member->syncRoles($nextRoles);

            FamilyCareMembershipHistory::query()->create([
                'user_id' => $member->id,
                'wilayah_id' => $member->wilayah_id ?? $member->familyCare?->wilayah_id,
                'family_care_id' => $member->family_care_id,
                'from_role' => AppRole::Participant->value,
                'to_role' => AppRole::MemberFc->value,
                'reason' => MembershipChangeReason::Promoted,
                'effective_date' => now()->toDateString(),
                'changed_by' => $actor->id,
            ]);
        });

        $freshMember = $member->fresh(['roles', 'wilayah', 'familyCare']) ?? $member;

        $redirect = redirect()
            ->back()
            ->with('status', "\"{$freshMember->name}\" berhasil dipromosikan menjadi Member FC.");

        if (empty($freshMember->password)) {
            $redirect->with('activation_invite', $invitationAction->execute($freshMember, $actor));
        }

        return $redirect;
    }

    public function regenerateActivationLink(
        Request $request,
        User $member,
        CreateAccountInvitationAction $invitationAction
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        abort_unless($this->canActorRegenerateActivation($actor, $member), 403, 'Anda tidak memiliki izin membuat ulang link aktivasi untuk akun ini.');

        $invite = $invitationAction->execute($member, $actor);
        $referer = $request->headers->get('referer');

        return redirect()
            ->to($referer ?: route('members.index'))
            ->with('status', "Link aktivasi baru untuk \"{$member->name}\" berhasil dibuat (berlaku 24 jam).")
            ->with('activation_invite', $invite);
    }

    public function resetPassword(
        Request $request,
        User $member,
        CreatePasswordResetLinkAction $resetLinkAction
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        abort_unless($this->canActorResetPassword($actor, $member), 403, 'Anda tidak memiliki izin mereset kata sandi akun ini.');
        abort_unless(
            $member->is_active && $member->is_whitelisted,
            403,
            'Akun ini sedang nonaktif sehingga tidak dapat dibuatkan link reset kata sandi.'
        );

        $invite = $resetLinkAction->execute($member, $actor);

        return redirect()
            ->back()
            ->with('status', "Link reset kata sandi untuk {$member->name} ({$member->member_code}) berhasil dibuat (berlaku 1 jam).")
            ->with('activation_invite', $invite);
    }

    public function destroy(
        Request $request,
        User $member,
        CompressProfileAvatarAction $avatarCompressor
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        abort_unless($this->canActorMutateTarget($actor, $member), 403, 'Anda tidak memiliki izin menghapus akun ini.');

        $name = $member->name;
        $hasAttendances = EventAttendance::query()->where('user_id', $member->id)->exists();
        $referer = $request->headers->get('referer');

        if ($hasAttendances) {
            $member->forceFill([
                'is_active' => false,
                'is_whitelisted' => false,
                'remember_token' => Str::random(60),
            ])->save();

            AccountInvitation::query()
                ->where('user_id', $member->id)
                ->whereNull('used_at')
                ->delete();

            if (config('session.driver') === 'database') {
                DB::table((string) config('session.table', 'sessions'))
                    ->where('user_id', $member->id)
                    ->delete();
            }

            return redirect()
                ->to($referer ?: route('members.index'))
                ->with('status', "\"{$name}\" dinonaktifkan agar histori kehadiran pertemuan tetap terjaga.");
        }

        // Permanently delete accounts without attendance records so phone/email/member_code can be reused
        $avatarCompressor->deleteIfExists($member->avatar_path);
        $member->accountInvitations()->delete();
        $member->membershipHistories()->delete();
        $member->syncRoles([]);
        if (config('session.driver') === 'database') {
            DB::table((string) config('session.table', 'sessions'))
                ->where('user_id', $member->id)
                ->delete();
        }
        $member->forceDelete();

        return redirect()
            ->to($referer ?: route('members.index'))
            ->with('status', "\"{$name}\" telah dihapus permanen dari direktori anggota.");
    }
}
