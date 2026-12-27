<?php

declare(strict_types=1);

namespace App\Http\Controllers\Head;

use App\Actions\Auth\CreatePasswordResetLinkAction;
use App\Actions\FamilyCare\WilayahManagementAction;
use App\Enums\AppRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Wilayah;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class WilayahManagementController extends Controller
{
    public function store(Request $request, WilayahManagementAction $action): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->isHeadDepartFc(), 403);

        $request->merge([
            'code' => $request->filled('code') ? strtoupper(trim((string) $request->input('code'))) : null,
        ]);

        $validated = $request->validate([
            'code' => ['nullable', 'string', 'max:24', Rule::unique('wilayahs', 'code')],
            'name' => ['required', 'string', 'max:120'],
            'region' => ['nullable', 'string', 'max:120'],
            'color_token' => ['nullable', 'string', Rule::in(Wilayah::COLOR_TOKENS)],
            'initial_leader_id' => ['nullable', 'uuid', 'exists:users,id'],
        ]);

        $wilayah = $action->createWilayah($validated, $actor);

        return redirect()
            ->route('head.dashboard')
            ->with('status', "Wilayah \"{$wilayah->name}\" berhasil dibuat.");
    }

    public function update(Request $request, Wilayah $wilayah): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->isHeadDepartFc(), 403);

        $request->merge([
            'code' => $request->filled('code') ? strtoupper(trim((string) $request->input('code'))) : null,
        ]);

        $validated = $request->validate([
            'code' => ['nullable', 'string', 'max:24', Rule::unique('wilayahs', 'code')->ignore($wilayah->id)],
            'name' => ['required', 'string', 'max:120'],
            'region' => ['nullable', 'string', 'max:120'],
            'color_token' => ['required', 'string', Rule::in(Wilayah::COLOR_TOKENS)],
            'is_active' => ['required', 'boolean'],
        ]);

        $wilayah->update([
            'code' => ! empty($validated['code']) ? $validated['code'] : $wilayah->code,
            'name' => trim((string) $validated['name']),
            'region' => ! empty($validated['region']) ? trim((string) $validated['region']) : null,
            'color_token' => $validated['color_token'],
            'is_active' => (bool) $validated['is_active'],
        ]);

        activity('wilayah')
            ->causedBy($actor)
            ->performedOn($wilayah)
            ->log("Memperbarui data Wilayah FC: {$wilayah->name}");

        return redirect()
            ->back()
            ->with('status', "Data \"{$wilayah->name}\" berhasil diperbarui.");
    }

    public function assignLeader(
        Request $request,
        Wilayah $wilayah,
        WilayahManagementAction $action
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->isHeadDepartFc(), 403);

        $validated = $request->validate([
            'leader_id' => ['required', 'uuid', 'exists:users,id'],
        ]);

        $candidate = User::query()->findOrFail((string) $validated['leader_id']);
        $action->assignLeaderWilayah($wilayah, $candidate, $actor);

        return redirect()
            ->back()
            ->with('status', "{$candidate->name} berhasil ditugaskan sebagai Leader Wilayah {$wilayah->name}.");
    }

    public function revokeLeader(
        Request $request,
        Wilayah $wilayah,
        User $leader,
        WilayahManagementAction $action
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->isHeadDepartFc(), 403);

        $action->revokeLeaderWilayah($wilayah, $leader, $actor);

        return redirect()
            ->back()
            ->with('status', "Peran Leader Wilayah {$leader->name} pada {$wilayah->name} telah dicabut.");
    }

    public function resetLeaderPassword(
        Request $request,
        Wilayah $wilayah,
        User $leader,
        CreatePasswordResetLinkAction $resetLinkAction
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->isHeadDepartFc(), 403);
        abort_unless(
            $leader->wilayah_id === $wilayah->id && $leader->hasAppRole(AppRole::LeaderWilayahFc),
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
            ->with('status', "Link reset kata sandi untuk Leader Wilayah {$leader->name} berhasil dibuat (berlaku 1 jam).")
            ->with('activation_invite', $invite);
    }
}
