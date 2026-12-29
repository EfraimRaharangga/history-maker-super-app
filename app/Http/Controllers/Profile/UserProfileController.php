<?php

declare(strict_types=1);

namespace App\Http\Controllers\Profile;

use App\Actions\Media\CompressProfileAvatarAction;
use App\Enums\AppRole;
use App\Http\Controllers\Controller;
use App\Support\InstagramHandleNormalizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserProfileController extends Controller
{
    public function visionMission(Request $request): Response
    {
        abort_if($request->user() === null, 401);

        return Inertia::render('VisionMission/Index');
    }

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
                'instagram_handle' => $user->instagram_handle,
                'instagram_url' => $user->instagramUrl(),
                'district' => $user->district,
                'sub_district' => $user->sub_district,
                'address' => $user->address,
                'formatted_address' => $user->formattedAddress(),
                'google_maps_url' => $user->googleMapsUrl(),
                'avatar_url' => $user->avatarUrl(),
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
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'email' => [
                'sometimes',
                'nullable',
                'email',
                'max:160',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'birth_date' => ['sometimes', 'nullable', 'date', 'before_or_equal:today'],
            'instagram_handle' => [
                'sometimes',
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
            'district' => ['sometimes', 'nullable', 'string', 'max:80'],
            'sub_district' => ['sometimes', 'nullable', 'string', 'max:80'],
            'address' => ['sometimes', 'nullable', 'string', 'max:500'],
        ], [
            'name.required' => 'Nama lengkap tidak boleh kosong.',
            'email.email' => 'Format email tidak valid.',
            'email.unique' => 'Email ini sudah digunakan oleh akun lain.',
            'birth_date.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
        ]);

        $updates = [];
        if (array_key_exists('name', $validated)) {
            $updates['name'] = trim((string) $validated['name']);
        }
        if (array_key_exists('email', $validated)) {
            $updates['email'] = ! empty($validated['email']) ? strtolower(trim((string) $validated['email'])) : null;
        }
        if (array_key_exists('birth_date', $validated)) {
            $updates['birth_date'] = ! empty($validated['birth_date']) ? $validated['birth_date'] : null;
        }
        if (array_key_exists('instagram_handle', $validated)) {
            $updates['instagram_handle'] = InstagramHandleNormalizer::normalize(
                is_string($validated['instagram_handle']) ? $validated['instagram_handle'] : null
            );
        }
        foreach (['district', 'sub_district', 'address'] as $addrCol) {
            if (array_key_exists($addrCol, $validated)) {
                $cleanVal = is_string($validated[$addrCol]) ? trim($validated[$addrCol]) : '';
                $updates[$addrCol] = $cleanVal === '' ? null : $cleanVal;
            }
        }

        if ($updates !== []) {
            $user->update($updates);
        }

        return redirect()
            ->route('profile.show')
            ->with('status', 'Informasi profil berhasil diperbarui.');
    }

    public function updateAvatar(Request $request, CompressProfileAvatarAction $compressor): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'avatar.required' => 'Pilih foto terlebih dahulu.',
            'avatar.image' => 'Berkas harus berupa gambar (JPG, PNG, atau WebP).',
            'avatar.mimes' => 'Format foto yang didukung: JPG, JPEG, PNG, atau WebP.',
            'avatar.max' => 'Ukuran berkas maksimal 5MB sebelum kompresi.',
        ]);

        $newPath = $compressor->execute($request->file('avatar'), $user->id);
        $compressor->deleteIfExists($user->avatar_path);

        $user->update(['avatar_path' => $newPath]);

        return redirect()
            ->route('profile.show')
            ->with('status', 'Foto profil berhasil diperbarui.');
    }

    public function destroyAvatar(Request $request, CompressProfileAvatarAction $compressor): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 401);

        $compressor->deleteIfExists($user->avatar_path);
        $user->update(['avatar_path' => null]);

        return redirect()
            ->route('profile.show')
            ->with('status', 'Foto profil berhasil dihapus.');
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

        $user->forceFill([
            'password' => Hash::make((string) $validated['password']),
            'remember_token' => Str::random(60),
        ])->save();

        if (config('session.driver') === 'database') {
            DB::table((string) config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->where('id', '!=', $request->session()->getId())
                ->delete();
        }

        return redirect()
            ->route('profile.show')
            ->with('status', 'Kata sandi Anda berhasil diperbarui.');
    }
}
