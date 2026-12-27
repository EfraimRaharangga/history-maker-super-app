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
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class PasswordResetLinkController extends Controller
{
    public function show(Request $request, string $token): Response
    {
        $currentUser = $request->user();
        if ($currentUser !== null) {
            return Inertia::render('Auth/ResetPasswordLink', [
                'state' => 'authenticated_conflict',
                'currentUserName' => $currentUser->name,
                'token' => $token,
            ]);
        }

        $invitation = AccountInvitation::query()
            ->with(['user.roles', 'user.wilayah', 'user.familyCare'])
            ->where('token_hash', AccountInvitation::hashToken($token))
            ->where('purpose', AccountInvitation::PURPOSE_PASSWORD_RESET)
            ->first();

        if ($invitation === null || $invitation->user === null) {
            return Inertia::render('Auth/ResetPasswordLink', [
                'state' => 'invalid',
                'reason' => 'invalid',
            ]);
        }

        /** @var User $user */
        $user = $invitation->user;

        if ($invitation->used_at !== null) {
            return Inertia::render('Auth/ResetPasswordLink', [
                'state' => 'invalid',
                'reason' => 'used',
            ]);
        }

        if (! $invitation->expires_at->isFuture()) {
            return Inertia::render('Auth/ResetPasswordLink', [
                'state' => 'invalid',
                'reason' => 'expired',
            ]);
        }

        if (! $user->is_active || ! $user->is_whitelisted || empty($user->password)) {
            return Inertia::render('Auth/ResetPasswordLink', [
                'state' => 'invalid',
                'reason' => 'invalid',
            ]);
        }

        return Inertia::render('Auth/ResetPasswordLink', [
            'state' => 'valid',
            'token' => $token,
            'account' => [
                'name' => $user->name,
                'member_code' => $user->member_code,
                'phone' => $user->phone,
                'role_label' => $user->fcTierRole()->label(),
                'rayon_name' => $user->familyCare?->name,
                'wilayah_name' => $user->wilayah?->name,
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
            ->where('purpose', AccountInvitation::PURPOSE_PASSWORD_RESET)
            ->first();

        if ($invitation === null || $invitation->user === null) {
            return redirect()->route('password-reset.show', ['token' => $token]);
        }

        /** @var User $user */
        $user = $invitation->user;

        if (
            $invitation->used_at !== null
            || ! $invitation->expires_at->isFuture()
            || ! $user->is_active
            || ! $user->is_whitelisted
            || empty($user->password)
        ) {
            return redirect()->route('password-reset.show', ['token' => $token]);
        }

        $validated = $request->validate([
            'password' => ['required', 'string', 'max:255', Password::min(8), 'confirmed'],
        ], [
            'password.required' => 'Masukkan kata sandi baru Anda.',
            'password.min' => 'Kata sandi minimal terdiri dari 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
        ]);

        $resetCompleted = DB::transaction(static function () use ($invitation, $user, $validated): bool {
            $locked = AccountInvitation::query()
                ->where('id', $invitation->id)
                ->lockForUpdate()
                ->first();

            if (
                $locked === null
                || $locked->purpose !== AccountInvitation::PURPOSE_PASSWORD_RESET
                || $locked->used_at !== null
                || ! $locked->expires_at->isFuture()
            ) {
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
                || empty($freshUser->password)
            ) {
                return false;
            }

            $freshUser->forceFill([
                'password' => Hash::make((string) $validated['password']),
                'remember_token' => Str::random(60),
                'last_login_at' => now(),
            ])->save();

            $locked->update(['used_at' => now()]);

            AccountInvitation::query()
                ->where('user_id', $freshUser->id)
                ->where('id', '!=', $locked->id)
                ->whereNull('used_at')
                ->delete();

            if (config('session.driver') === 'database') {
                DB::table((string) config('session.table', 'sessions'))
                    ->where('user_id', $freshUser->id)
                    ->delete();
            }

            return true;
        });

        if (! $resetCompleted) {
            return redirect()->route('password-reset.show', ['token' => $token]);
        }

        $user->refresh()->loadMissing('roles');

        activity('security')
            ->causedBy($user)
            ->performedOn($user)
            ->withProperties(['member_code' => $user->member_code])
            ->log('Mengatur ulang kata sandi melalui link reset');

        Auth::login($user, true);
        $request->session()->regenerate();
        $request->session()->flash('status', 'Kata sandi Anda berhasil diperbarui. Semua sesi di perangkat lain telah dikeluarkan.');

        return Inertia::location(route($user->defaultHomeRouteName()));
    }

    public function logoutForReset(Request $request, string $token): SymfonyResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Inertia::location(route('password-reset.show', ['token' => $token]));
    }
}
