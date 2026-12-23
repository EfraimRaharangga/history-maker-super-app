<?php

declare(strict_types=1);

namespace App\Http\Controllers\Profile;

use App\Enums\AppRole;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserProfileController extends Controller
{
    public function show(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $user->loadMissing(['roles', 'wilayah', 'familyCare.wilayah']);

        $roleDescriptions = [];
        foreach ($user->roleValues() as $roleName) {
            $enum = AppRole::tryFrom($roleName);
            if ($enum !== null) {
                $roleDescriptions[] = [
                    'value' => $enum->value,
                    'label' => $enum->label(),
                    'description' => $enum->description(),
                ];
            }
        }

        return Inertia::render('Profile/Index', [
            'profile' => [
                'id' => $user->id,
                'member_code' => $user->member_code,
                'name' => $user->name,
                'phone' => $user->phone,
                'email' => $user->email,
                'birth_date' => $user->birth_date?->toDateString(),
                'birth_date_formatted' => $user->birth_date?->translatedFormat('d M Y'),
                'joined_at_formatted' => $user->effectiveJoinedAt()->translatedFormat('d M Y'),
                'wilayah_name' => $user->wilayah?->name ?? $user->familyCare?->wilayah?->name,
                'family_care_name' => $user->familyCare?->name,
                'family_care_region' => $user->familyCare?->region,
                'is_active' => $user->is_active,
                'roles' => $roleDescriptions,
            ],
        ]);
    }

    public function updateInfo(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $validated = $request->validate([
            'email' => [
                'nullable',
                'email',
                'max:160',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'birth_date' => ['nullable', 'date', 'before_or_equal:today'],
        ]);

        $user->update([
            'email' => ! empty($validated['email']) ? strtolower(trim((string) $validated['email'])) : null,
            'birth_date' => ! empty($validated['birth_date']) ? $validated['birth_date'] : null,
        ]);

        return redirect()
            ->route('profile.show')
            ->with('status', 'Informasi profil pribadi berhasil diperbarui.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', Password::min(8), 'confirmed'],
        ], [
            'current_password.current_password' => 'Kata sandi saat ini tidak sesuai.',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
            'password.min' => 'Kata sandi baru minimal 8 karakter.',
        ]);

        $user->update([
            'password' => Hash::make((string) $validated['password']),
        ]);

        return redirect()
            ->route('profile.show')
            ->with('status', 'Kata sandi Anda berhasil diperbarui.');
    }
}
