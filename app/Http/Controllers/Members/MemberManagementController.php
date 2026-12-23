<?php

declare(strict_types=1);

namespace App\Http\Controllers\Members;

use App\Actions\Auth\ResetUserPasswordAction;
use App\Enums\AppRole;
use App\Enums\MembershipChangeReason;
use App\Http\Controllers\Controller;
use App\Models\EventAttendance;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\User;
use App\Models\Wilayah;
use App\Support\MemberCodeGenerator;
use App\Support\PhoneNormalizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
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
        if (! $this->canActorMutateTarget($actor, $target)) {
            return false;
        }

        return $target->isMemberFc()
            || $target->isLeaderRayonFc()
            || $target->isLeaderWilayahFc()
            || $target->isFuTeam();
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

        $baseQuery = User::query()->with(['roles', 'wilayah', 'familyCare', 'membershipHistories']);

        if ($level === 'wilayah') {
            $baseQuery->forWilayah((string) $actor->wilayah_id);
        } elseif ($level === 'rayon') {
            $baseQuery->forFamilyCare((string) $actor->family_care_id);
        }

        $scopedUsers = $baseQuery->orderBy('name')->get();

        $summary = [
            'total' => $scopedUsers->count(),
            'leader_wilayah' => $scopedUsers->filter(static fn (User $u): bool => $u->isLeaderWilayahFc())->count(),
            'leader_rayon' => $scopedUsers->filter(static fn (User $u): bool => $u->isLeaderRayonFc())->count(),
            'members' => $scopedUsers->filter(static fn (User $u): bool => ! $u->isHeadDepartFc() && ! $u->isLeaderWilayahFc() && ! $u->isLeaderRayonFc() && $u->isMemberFc())->count(),
            'participants' => $scopedUsers->filter(static fn (User $u): bool => ! $u->isHeadDepartFc() && ! $u->isLeaderWilayahFc() && ! $u->isLeaderRayonFc() && ! $u->isMemberFc() && $u->isParticipant())->count(),
            'active' => $scopedUsers->where('is_active', true)->count(),
        ];

        $filtered = $scopedUsers->filter(function (User $u) use ($level, $wilayahFilter, $rayonFilter, $roleFilter, $statusFilter, $searchFilter): bool {
            if ($level === 'head' && $wilayahFilter !== 'all' && Str::isUuid($wilayahFilter) && $u->wilayah_id !== $wilayahFilter) {
                return false;
            }
            if (($level === 'head' || $level === 'wilayah') && $rayonFilter !== 'all' && Str::isUuid($rayonFilter) && $u->family_care_id !== $rayonFilter) {
                return false;
            }

            if ($roleFilter !== 'all' && ! $u->hasAppRole(AppRole::from($roleFilter))) {
                return false;
            }

            if ($statusFilter === 'active' && ! $u->is_active) {
                return false;
            }
            if ($statusFilter === 'inactive' && $u->is_active) {
                return false;
            }
            if ($statusFilter === 'whitelisted' && ! $u->is_whitelisted) {
                return false;
            }

            if ($searchFilter !== '') {
                $q = mb_strtolower($searchFilter);
                $haystack = mb_strtolower(implode(' ', [
                    $u->name,
                    $u->member_code,
                    $u->phone ?? '',
                    $u->email ?? '',
                    $u->wilayah?->name ?? '',
                    $u->familyCare?->name ?? '',
                ]));
                if (! str_contains($haystack, $q)) {
                    return false;
                }
            }

            return true;
        });

        $members = $filtered
            ->sortBy(static function (User $u): string {
                $rank = match ($u->fcTierRole()) {
                    AppRole::HeadDepartFc => '1',
                    AppRole::LeaderWilayahFc => '2',
                    AppRole::LeaderRayonFc => '3',
                    AppRole::MemberFc => '4',
                    AppRole::FuTeam => '5',
                    AppRole::Participant => '6',
                };

                return $rank.'_'.mb_strtolower($u->name);
            })
            ->values()
            ->map(function (User $u) use ($actor): array {
                $primary = $u->fcTierRole();
                $canEdit = $this->canActorMutateTarget($actor, $u);
                $canReset = $this->canActorResetPassword($actor, $u);

                return [
                    'id' => $u->id,
                    'member_code' => $u->member_code,
                    'name' => $u->name,
                    'phone' => $u->phone,
                    'email' => $u->email,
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
                    'has_served_as_rayon_leader' => $u->hasServedAsRayonLeader(),
                    'is_leadership' => $u->isHeadDepartFc() || $u->isLeaderWilayahFc() || $u->isLeaderRayonFc(),
                    'is_whitelisted' => $u->is_whitelisted,
                    'is_active' => $u->is_active,
                    'has_password' => ! empty($u->password),
                    'can_edit' => $canEdit,
                    'can_reset_password' => $canReset,
                ];
            })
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

        return Inertia::render('Members/Index', [
            'contextLabel' => $contextLabel,
            'scopeLevel' => $level,
            'members' => $members,
            'summary' => $summary,
            'manageableRoles' => $manageableRoles,
            'wilayahOptions' => $wilayahOptions,
            'rayonOptions' => $rayonOptions,
            'filters' => [
                'wilayah_id' => $wilayahFilter,
                'family_care_id' => $rayonFilter,
                'role' => $roleFilter,
                'status' => $statusFilter,
                'search' => $searchFilter,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        $level = $this->scopeLevel($actor);

        $request->merge([
            'phone' => PhoneNormalizer::normalize($request->input('phone')),
            'member_code' => MemberCodeGenerator::normalize($request->input('member_code')),
            'email' => $request->filled('email') ? strtolower(trim((string) $request->input('email'))) : null,
        ]);

        $allowedRoles = match ($level) {
            'head' => [AppRole::LeaderWilayahFc->value, AppRole::LeaderRayonFc->value, AppRole::MemberFc->value, AppRole::Participant->value, AppRole::FuTeam->value],
            'wilayah' => [AppRole::LeaderRayonFc->value, AppRole::MemberFc->value, AppRole::Participant->value],
            default => [AppRole::MemberFc->value, AppRole::Participant->value],
        };

        $roleValue = (string) $request->input('role', AppRole::Participant->value);
        $isParticipant = $roleValue === AppRole::Participant->value;

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'role' => ['required', 'string', Rule::in($allowedRoles)],
            'wilayah_id' => ['nullable', 'uuid', 'exists:wilayahs,id'],
            'family_care_id' => ['nullable', 'uuid', 'exists:family_cares,id'],
            'member_code' => ['nullable', 'string', 'max:32', Rule::unique('users', 'member_code')],
            'phone' => [$isParticipant ? 'nullable' : 'required', 'string', 'max:24', Rule::unique('users', 'phone')],
            'email' => ['nullable', 'email', 'max:160', Rule::unique('users', 'email')],
            'birth_date' => ['nullable', 'date', 'before_or_equal:today'],
            'joined_at' => ['nullable', 'date'],
            'password' => [$isParticipant ? 'nullable' : 'required', Password::min(8)],
            'has_served_as_rayon_leader' => ['nullable', 'boolean'],
            'is_fu_team' => ['nullable', 'boolean'],
            'is_active' => ['required', 'boolean'],
        ], [
            'phone.unique' => 'No. HP ini sudah terdaftar. Jika orang tersebut sudah tercatat sebagai Participant, edit datanya dan promosikan perannya.',
        ]);

        $hasServedFlag = $level === 'head'
            ? $request->boolean('has_served_as_rayon_leader')
            : false;

        if ($roleValue === AppRole::LeaderWilayahFc->value && ! $hasServedFlag) {
            return redirect()->back()->withErrors([
                'role' => 'Hanya anggota yang pernah atau sedang menjabat sebagai Leader Rayon FC yang dapat diangkat menjadi Leader Wilayah FC.',
            ]);
        }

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

        $joinedAt = ! empty($validated['joined_at']) ? (string) $validated['joined_at'] : now()->toDateString();
        $isOfficial = ! $isParticipant && $roleValue !== AppRole::FuTeam->value;

        $user = User::query()->create([
            'wilayah_id' => $targetWilayahId,
            'family_care_id' => $targetRayonId,
            'member_code' => $validated['member_code'] ?: MemberCodeGenerator::generate(),
            'name' => trim((string) $validated['name']),
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'birth_date' => ! empty($validated['birth_date']) ? $validated['birth_date'] : null,
            'joined_at' => $joinedAt,
            'became_member_at' => $isOfficial ? $joinedAt : null,
            'has_served_as_rayon_leader' => $hasServedFlag || $roleValue === AppRole::LeaderRayonFc->value,
            'password' => ! $isParticipant && ! empty($validated['password']) ? Hash::make((string) $validated['password']) : null,
            'is_whitelisted' => ! $isParticipant,
            'is_active' => (bool) $validated['is_active'],
        ]);

        $roles = [$roleValue];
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

        return redirect()
            ->route('members.index')
            ->with('status', "Anggota \"{$user->name}\" ({$user->member_code}) berhasil ditambahkan.");
    }

    public function update(Request $request, User $member): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        abort_unless($this->canActorMutateTarget($actor, $member), 403, 'Anda tidak memiliki izin mengubah akun ini.');

        $level = $this->scopeLevel($actor);

        $request->merge([
            'phone' => PhoneNormalizer::normalize($request->input('phone')),
            'member_code' => MemberCodeGenerator::normalize($request->input('member_code')),
            'email' => $request->filled('email') ? strtolower(trim((string) $request->input('email'))) : null,
        ]);

        $allowedRoles = match ($level) {
            'head' => [AppRole::LeaderWilayahFc->value, AppRole::LeaderRayonFc->value, AppRole::MemberFc->value, AppRole::Participant->value, AppRole::FuTeam->value],
            'wilayah' => [AppRole::LeaderRayonFc->value, AppRole::MemberFc->value, AppRole::Participant->value],
            default => [AppRole::MemberFc->value, AppRole::Participant->value],
        };

        $roleValue = (string) $request->input('role', $member->fcTierRole()->value);
        $isParticipant = $roleValue === AppRole::Participant->value;
        $needsPassword = ! $isParticipant && empty($member->password);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'role' => ['required', 'string', Rule::in($allowedRoles)],
            'wilayah_id' => ['nullable', 'uuid', 'exists:wilayahs,id'],
            'family_care_id' => ['nullable', 'uuid', 'exists:family_cares,id'],
            'member_code' => ['nullable', 'string', 'max:32', Rule::unique('users', 'member_code')->ignore($member->id)],
            'phone' => [$isParticipant ? 'nullable' : 'required', 'string', 'max:24', Rule::unique('users', 'phone')->ignore($member->id)],
            'email' => ['nullable', 'email', 'max:160', Rule::unique('users', 'email')->ignore($member->id)],
            'birth_date' => ['nullable', 'date', 'before_or_equal:today'],
            'joined_at' => ['nullable', 'date'],
            'password' => [$needsPassword ? 'required' : 'nullable', Password::min(8)],
            'has_served_as_rayon_leader' => ['nullable', 'boolean'],
            'is_fu_team' => ['nullable', 'boolean'],
            'is_active' => ['required', 'boolean'],
        ]);

        $willHaveServed = $member->hasServedAsRayonLeader()
            || ($level === 'head' && $request->boolean('has_served_as_rayon_leader'))
            || $roleValue === AppRole::LeaderRayonFc->value;

        if ($roleValue === AppRole::LeaderWilayahFc->value && ! $willHaveServed) {
            return redirect()->back()->withErrors([
                'role' => 'Hanya anggota yang pernah atau sedang menjabat sebagai Leader Rayon FC yang dapat dipromosikan menjadi Leader Wilayah FC.',
            ]);
        }

        if ($level === 'head') {
            $targetRayon = ! empty($validated['family_care_id'])
                ? FamilyCare::query()->findOrFail((string) $validated['family_care_id'])
                : null;
            $targetWilayahId = $targetRayon?->wilayah_id ?? ($validated['wilayah_id'] ?? $member->wilayah_id);
            $targetRayonId = $targetRayon?->id;
        } elseif ($level === 'wilayah') {
            $targetWilayahId = (string) $actor->wilayah_id;
            $targetRayon = ! empty($validated['family_care_id'])
                ? FamilyCare::query()->forWilayah($targetWilayahId)->findOrFail((string) $validated['family_care_id'])
                : null;
            $targetRayonId = $targetRayon?->id;
        } else {
            $targetWilayahId = $member->wilayah_id;
            $targetRayonId = $member->family_care_id;
        }

        $previousRole = $member->fcTierRole()->value;
        $previousRayonId = $member->family_care_id;

        $payload = [
            'wilayah_id' => $targetWilayahId,
            'family_care_id' => $targetRayonId,
            'member_code' => $validated['member_code'] ?: $member->member_code,
            'name' => trim((string) $validated['name']),
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'birth_date' => ! empty($validated['birth_date']) ? $validated['birth_date'] : null,
            'joined_at' => ! empty($validated['joined_at']) ? $validated['joined_at'] : $member->joined_at,
            'has_served_as_rayon_leader' => $willHaveServed,
            'is_whitelisted' => ! $isParticipant,
            'is_active' => (bool) $validated['is_active'],
        ];

        if (! $isParticipant && $roleValue !== AppRole::FuTeam->value && $member->became_member_at === null) {
            $payload['became_member_at'] = now()->toDateString();
        }

        if (! empty($validated['password'])) {
            $payload['password'] = Hash::make((string) $validated['password']);
        }

        $member->update($payload);

        $nextRoles = [$roleValue];
        if ($level === 'head') {
            if ($request->boolean('is_fu_team') && ! in_array(AppRole::FuTeam->value, $nextRoles, true)) {
                $nextRoles[] = AppRole::FuTeam->value;
            }
        } elseif ($member->isFuTeam() && ! in_array(AppRole::FuTeam->value, $nextRoles, true)) {
            $nextRoles[] = AppRole::FuTeam->value;
        }
        $member->syncRoles($nextRoles);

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

        return redirect()
            ->route('members.index')
            ->with('status', "Data \"{$member->name}\" berhasil diperbarui.");
    }

    public function resetPassword(
        Request $request,
        User $member,
        ResetUserPasswordAction $resetAction
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        abort_unless($this->canActorResetPassword($actor, $member), 403, 'Anda tidak memiliki izin mereset kata sandi akun ini.');

        $validated = $request->validate([
            'password' => ['required', Password::min(8), 'confirmed'],
        ]);

        $resetAction->execute($member, (string) $validated['password'], $actor);

        return redirect()
            ->back()
            ->with('status', "Kata sandi untuk {$member->name} ({$member->member_code}) berhasil direset.");
    }

    public function destroy(Request $request, User $member): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canAccessMembersDirectory(), 403);
        abort_unless($this->canActorMutateTarget($actor, $member), 403, 'Anda tidak memiliki izin menghapus akun ini.');

        $name = $member->name;
        $hasAttendances = EventAttendance::query()->where('user_id', $member->id)->exists();

        if ($hasAttendances) {
            $member->update([
                'is_active' => false,
                'is_whitelisted' => false,
            ]);

            return redirect()
                ->route('members.index')
                ->with('status', "\"{$name}\" dinonaktifkan agar histori kehadiran pertemuan tetap terjaga.");
        }

        $member->delete();

        return redirect()
            ->route('members.index')
            ->with('status', "\"{$name}\" telah dihapus dari direktori anggota.");
    }
}
