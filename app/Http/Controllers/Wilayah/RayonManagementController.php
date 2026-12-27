<?php

declare(strict_types=1);

namespace App\Http\Controllers\Wilayah;

use App\Actions\Auth\CreatePasswordResetLinkAction;
use App\Actions\FamilyCare\CreateFamilyCareAction;
use App\Enums\AppRole;
use App\Http\Controllers\Controller;
use App\Models\FamilyCare;
use App\Models\User;
use App\Models\Wilayah;
use App\Support\MemberCodeGenerator;
use App\Support\PhoneNormalizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class RayonManagementController extends Controller
{
    private function authorizeWilayahAccess(Request $request, Wilayah $wilayah): User
    {
        $actor = $request->user();
        abort_unless(
            $actor !== null && ($actor->isHeadDepartFc() || ($actor->canManageOwnWilayah() && $actor->wilayah_id === $wilayah->id)),
            403,
            'Anda hanya dapat mengelola rayon pada wilayah Anda sendiri.'
        );

        return $actor;
    }

    private function ensureCanMutateTargetUser(User $actor, User $target): void
    {
        if (! $actor->isHeadDepartFc()) {
            $target->loadMissing('roles');
            abort_if(
                $target->id === $actor->id || $target->isHeadDepartFc() || $target->isLeaderWilayahFc(),
                403,
                'Anda tidak dapat mengubah, mencabut, atau mereset kata sandi akun dengan tingkat peran setara atau lebih tinggi.'
            );
        }
    }

    private function ensureCanAssignAsRayonLeader(User $actor, User $target): void
    {
        if (! $actor->isHeadDepartFc()) {
            $target->loadMissing('roles');
            abort_if(
                $target->isHeadDepartFc()
                    || ($target->isLeaderWilayahFc() && $target->id !== $actor->id),
                403,
                'Anda tidak dapat menugaskan Head Depart FC atau rekan Leader Wilayah FC lain sebagai Leader Rayon FC.'
            );
        }
    }

    public function store(Request $request, CreateFamilyCareAction $action): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && ($actor->isHeadDepartFc() || $actor->canManageOwnWilayah()), 403);

        $wilayahId = $actor->isHeadDepartFc()
            ? (string) $request->input('wilayah_id')
            : (string) $actor->wilayah_id;

        $wilayah = Wilayah::query()->findOrFail($wilayahId);
        $this->authorizeWilayahAccess($request, $wilayah);

        $request->merge([
            'code' => $request->filled('code') ? strtoupper(trim((string) $request->input('code'))) : null,
            'new_leader_phone' => PhoneNormalizer::normalize($request->input('new_leader_phone')),
            'new_leader_member_code' => MemberCodeGenerator::normalize($request->input('new_leader_member_code')),
        ]);

        $validated = $request->validate([
            'code' => ['nullable', 'string', 'max:24', Rule::unique('family_cares', 'code')],
            'name' => ['required', 'string', 'max:120'],
            'region' => ['nullable', 'string', 'max:120'],
            'color_token' => ['nullable', 'string', Rule::in(FamilyCare::COLOR_TOKENS)],
            'regular_schedule' => ['nullable', 'string', 'max:160'],
            'leader_mode' => ['required', 'string', Rule::in(['none', 'existing', 'new'])],
            'existing_leader_id' => ['nullable', 'required_if:leader_mode,existing', 'uuid', 'exists:users,id'],
            'new_leader_name' => ['nullable', 'required_if:leader_mode,new', 'string', 'max:120'],
            'new_leader_phone' => [
                'nullable',
                'required_if:leader_mode,new',
                'string',
                'max:24',
                Rule::unique('users', 'phone'),
            ],
            'new_leader_member_code' => [
                'nullable',
                'string',
                'max:32',
                Rule::unique('users', 'member_code'),
            ],
            'new_leader_email' => ['nullable', 'email', 'max:160', Rule::unique('users', 'email')],
            'new_leader_birth_date' => ['nullable', 'date', 'before_or_equal:today'],
            'new_leader_password' => ['nullable', 'required_if:leader_mode,new', Password::min(8)],
        ]);

        if ($validated['leader_mode'] === 'existing' && ! empty($validated['existing_leader_id'])) {
            $candidate = User::query()->findOrFail((string) $validated['existing_leader_id']);
            if (! $actor->isHeadDepartFc() && $candidate->wilayah_id !== $wilayah->id) {
                abort(403, 'Anda hanya dapat menugaskan anggota dari wilayah Anda sendiri.');
            }
            $this->ensureCanAssignAsRayonLeader($actor, $candidate);
        }

        $rayon = $action->execute($wilayah, $validated, $actor);

        return redirect()
            ->route('wilayah.dashboard', $actor->isHeadDepartFc() ? ['wilayah_id' => $wilayah->id] : [])
            ->with('status', "Rayon \"{$rayon->name}\" berhasil dibuat.");
    }

    public function update(Request $request, FamilyCare $rayon): RedirectResponse
    {
        $wilayah = Wilayah::query()->findOrFail((string) $rayon->wilayah_id);
        $actor = $this->authorizeWilayahAccess($request, $wilayah);

        $request->merge([
            'code' => $request->filled('code') ? strtoupper(trim((string) $request->input('code'))) : null,
        ]);

        $validated = $request->validate([
            'code' => ['nullable', 'string', 'max:24', Rule::unique('family_cares', 'code')->ignore($rayon->id)],
            'name' => ['required', 'string', 'max:120'],
            'region' => ['nullable', 'string', 'max:120'],
            'color_token' => ['required', 'string', Rule::in(FamilyCare::COLOR_TOKENS)],
            'regular_schedule' => ['nullable', 'string', 'max:160'],
            'is_active' => ['required', 'boolean'],
        ]);

        $rayon->update([
            'code' => ! empty($validated['code']) ? $validated['code'] : $rayon->code,
            'name' => trim((string) $validated['name']),
            'region' => ! empty($validated['region']) ? trim((string) $validated['region']) : null,
            'color_token' => $validated['color_token'],
            'regular_schedule' => ! empty($validated['regular_schedule']) ? trim((string) $validated['regular_schedule']) : null,
            'is_active' => (bool) $validated['is_active'],
        ]);

        activity('rayon')
            ->causedBy($actor)
            ->performedOn($rayon)
            ->log("Memperbarui data Rayon FC: {$rayon->name}");

        return redirect()
            ->back()
            ->with('status', "Data \"{$rayon->name}\" berhasil diperbarui.");
    }

    public function assignLeader(
        Request $request,
        FamilyCare $rayon,
        CreateFamilyCareAction $action
    ): RedirectResponse {
        $wilayah = Wilayah::query()->findOrFail((string) $rayon->wilayah_id);
        $actor = $this->authorizeWilayahAccess($request, $wilayah);

        $request->merge([
            'new_leader_phone' => PhoneNormalizer::normalize($request->input('new_leader_phone')),
            'new_leader_member_code' => MemberCodeGenerator::normalize($request->input('new_leader_member_code')),
        ]);

        $validated = $request->validate([
            'leader_mode' => ['required', 'string', Rule::in(['existing', 'new'])],
            'existing_leader_id' => ['nullable', 'required_if:leader_mode,existing', 'uuid', 'exists:users,id'],
            'new_leader_name' => ['nullable', 'required_if:leader_mode,new', 'string', 'max:120'],
            'new_leader_phone' => [
                'nullable',
                'required_if:leader_mode,new',
                'string',
                'max:24',
                Rule::unique('users', 'phone'),
            ],
            'new_leader_member_code' => [
                'nullable',
                'string',
                'max:32',
                Rule::unique('users', 'member_code'),
            ],
            'new_leader_email' => ['nullable', 'email', 'max:160', Rule::unique('users', 'email')],
            'new_leader_birth_date' => ['nullable', 'date', 'before_or_equal:today'],
            'new_leader_password' => ['nullable', 'required_if:leader_mode,new', Password::min(8)],
        ]);

        if ($validated['leader_mode'] === 'existing') {
            $user = User::query()->findOrFail((string) $validated['existing_leader_id']);
            if (! $actor->isHeadDepartFc() && $user->wilayah_id !== $wilayah->id) {
                abort(403, 'Anda hanya dapat mempromosikan anggota dari wilayah Anda sendiri.');
            }
            $this->ensureCanAssignAsRayonLeader($actor, $user);
            $action->attachExistingAsLeader($rayon, $user, $actor);
            $name = $user->name;
        } else {
            $leader = $action->createAndAttachNewLeader($rayon, $validated, $actor);
            $name = $leader->name;
        }

        return redirect()
            ->back()
            ->with('status', "{$name} berhasil ditugaskan sebagai Leader Rayon {$rayon->name}.");
    }

    public function revokeLeader(
        Request $request,
        FamilyCare $rayon,
        User $leader,
        CreateFamilyCareAction $action
    ): RedirectResponse {
        $wilayah = Wilayah::query()->findOrFail((string) $rayon->wilayah_id);
        $actor = $this->authorizeWilayahAccess($request, $wilayah);
        $this->ensureCanMutateTargetUser($actor, $leader);

        $action->revokeLeader($rayon, $leader, $actor);

        return redirect()
            ->back()
            ->with('status', "Peran Leader Rayon {$leader->name} pada {$rayon->name} telah dicabut.");
    }

    public function resetLeaderPassword(
        Request $request,
        FamilyCare $rayon,
        User $leader,
        CreatePasswordResetLinkAction $resetLinkAction
    ): RedirectResponse {
        $wilayah = Wilayah::query()->findOrFail((string) $rayon->wilayah_id);
        $actor = $this->authorizeWilayahAccess($request, $wilayah);
        $this->ensureCanMutateTargetUser($actor, $leader);

        abort_unless(
            $leader->family_care_id === $rayon->id && $leader->hasAppRole(AppRole::LeaderRayonFc),
            404
        );
        abort_unless(
            $leader->is_active && $leader->is_whitelisted && ! empty($leader->password),
            403,
            'Akun leader ini belum aktif atau belum menyelesaikan aktivasi.'
        );

        $invite = $resetLinkAction->execute($leader, $actor);

        return redirect()
            ->back()
            ->with('status', "Link reset kata sandi untuk Leader Rayon {$leader->name} berhasil dibuat (berlaku 1 jam).")
            ->with('activation_invite', $invite);
    }
}
