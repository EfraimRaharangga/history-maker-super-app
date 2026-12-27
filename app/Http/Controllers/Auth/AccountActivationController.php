<?php

declare(strict_types=1);

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AccountInvitation;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class AccountActivationController extends Controller
{
    public function show(Request $request, string $token): Response
    {
        $currentUser = $request->user();
        if ($currentUser !== null) {
            return Inertia::render('Auth/ActivateAccount', [
                'state' => 'authenticated_conflict',
                'currentUserName' => $currentUser->name,
                'token' => $token,
            ]);
        }

        $invitation = AccountInvitation::query()
            ->with(['user.roles', 'user.wilayah', 'user.familyCare'])
            ->where('token_hash', AccountInvitation::hashToken($token))
            ->where('purpose', AccountInvitation::PURPOSE_ACTIVATION)
            ->first();

        if ($invitation === null || $invitation->user === null) {
            return Inertia::render('Auth/ActivateAccount', [
                'state' => 'invalid',
                'reason' => 'invalid',
            ]);
        }

        /** @var User $user */
        $user = $invitation->user;

        if ($invitation->used_at !== null || ! empty($user->password)) {
            return Inertia::render('Auth/ActivateAccount', [
                'state' => 'invalid',
                'reason' => 'used',
            ]);
        }

        if (! $invitation->expires_at->isFuture()) {
            return Inertia::render('Auth/ActivateAccount', [
                'state' => 'invalid',
                'reason' => 'expired',
            ]);
        }

        if (! $user->is_active || ! $user->is_whitelisted || ! $user->isPendingActivation()) {
            return Inertia::render('Auth/ActivateAccount', [
                'state' => 'invalid',
                'reason' => 'invalid',
            ]);
        }

        return Inertia::render('Auth/ActivateAccount', [
            'state' => 'valid',
            'token' => $token,
            'account' => [
                'name' => $user->name,
                'member_code' => $user->member_code,
                'phone' => $user->phone,
                'role_label' => $user->fcTierRole()->label(),
                'rayon_name' => $user->familyCare?->name,
                'wilayah_name' => $user->wilayah?->name,
                'email' => $user->email,
                'birth_date' => $user->birth_date?->toDateString(),
                'expires_at_formatted' => $invitation->expires_at->translatedFormat('d M Y, H:i').' WIB',
            ],
        ]);
    }

    public function store(Request $request, string $token): SymfonyResponse
    {
        abort_if($request->user() !== null, 403);

        $invitation = AccountInvitation::query()
            ->with('user.roles')
            ->where('token_hash', AccountInvitation::hashToken($token))
            ->where('purpose', AccountInvitation::PURPOSE_ACTIVATION)
            ->first();

        if ($invitation === null || $invitation->user === null) {
            return redirect()->route('activation.show', ['token' => $token]);
        }

        /** @var User $user */
        $user = $invitation->user;

        if (
            $invitation->used_at !== null
            || ! $invitation->expires_at->isFuture()
            || ! $user->is_active
            || ! $user->is_whitelisted
            || ! $user->isPendingActivation()
        ) {
            return redirect()->route('activation.show', ['token' => $token]);
        }

        $request->merge([
            'email' => $request->filled('email') ? strtolower(trim((string) $request->input('email'))) : null,
        ]);

        $validated = $request->validate([
            'password' => ['required', 'string', 'max:255', Password::min(8), 'confirmed'],
            'birth_date' => ['nullable', 'date', 'before_or_equal:today'],
            'email' => ['nullable', 'email', 'max:160', Rule::unique('users', 'email')->ignore($user->id)],
        ], [
            'password.required' => 'Masukkan kata sandi baru Anda.',
            'password.min' => 'Kata sandi minimal terdiri dari 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
            'birth_date.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
            'email.email' => 'Format email tidak valid.',
            'email.unique' => 'Email ini sudah digunakan oleh akun lain.',
        ]);

        $activated = DB::transaction(static function () use ($invitation, $user, $validated): bool {
            $locked = AccountInvitation::query()
                ->where('id', $invitation->id)
                ->lockForUpdate()
                ->first();

            if ($locked === null || $locked->purpose !== AccountInvitation::PURPOSE_ACTIVATION || $locked->used_at !== null || ! $locked->expires_at->isFuture()) {
                return false;
            }

            $freshUser = User::query()
                ->with('roles')
                ->where('id', $user->id)
                ->lockForUpdate()
                ->first();

            if (
                $freshUser === null
                || ! $freshUser->is_active
                || ! $freshUser->is_whitelisted
                || ! $freshUser->isPendingActivation()
            ) {
                return false;
            }

            $updates = [
                'password' => Hash::make((string) $validated['password']),
                'remember_token' => Str::random(60),
                'last_login_at' => now(),
            ];

            if (! empty($validated['birth_date'])) {
                $updates['birth_date'] = $validated['birth_date'];
            }

            if (! empty($validated['email'])) {
                $updates['email'] = $validated['email'];
            }

            $freshUser->forceFill($updates)->save();

            $locked->update(['used_at' => now()]);

            AccountInvitation::query()
                ->where('user_id', $freshUser->id)
                ->where('id', '!=', $locked->id)
                ->whereNull('used_at')
                ->delete();

            return true;
        });

        if (! $activated) {
            return redirect()->route('activation.show', ['token' => $token]);
        }

        $user->refresh()->loadMissing('roles');

        activity('member_activation')
            ->causedBy($user)
            ->performedOn($user)
            ->withProperties(['member_code' => $user->member_code])
            ->log('Mengaktifkan akun melalui link undangan');

        Auth::login($user, true);
        $request->session()->regenerate();
        $request->session()->flash('status', "Selamat datang, {$user->name}! Akun Anda telah berhasil diaktifkan.");

        return Inertia::location(route($user->defaultHomeRouteName()));
    }

    public function logoutForActivation(Request $request, string $token): SymfonyResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Inertia::location(route('activation.show', ['token' => $token]));
    }
}
