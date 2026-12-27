<?php

declare(strict_types=1);

use App\Actions\Auth\ResetUserPasswordAction;
use App\Actions\FamilyCare\CreateFamilyCareAction;
use App\Enums\AppRole;
use App\Models\FamilyCare;
use App\Models\User;
use App\Models\Wilayah;
use App\Support\PhoneNormalizer;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('allows any authenticated login-capable role to view /visi-misi and update profile fields and compressed avatar', function (): void {
    Storage::fake('public');

    $fuUser = User::factory()->create([
        'name' => 'Nama Awal',
        'password' => Hash::make('oldpassword123'),
        'email' => null,
        'birth_date' => null,
    ]);
    $fuUser->assignRole(AppRole::FuTeam->value);

    // 1. Standalone Vision & Mission page
    $this->actingAs($fuUser)
        ->get(route('vision-mission.show'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('VisionMission/Index'));

    // 2. Profile page & independent partial updates (bottom-sheet editors)
    $this->actingAs($fuUser)->get(route('profile.show'))->assertOk();

    $this->actingAs($fuUser)
        ->patch(route('profile.update-info'), [
            'email' => 'fu.updated@historymaker.id',
            'birth_date' => '2000-02-29',
        ])
        ->assertRedirect(route('profile.show'));

    $fuUser->refresh();
    expect($fuUser->name)->toBe('Nama Awal')
        ->and($fuUser->email)->toBe('fu.updated@historymaker.id')
        ->and($fuUser->birth_date?->toDateString())->toBe('2000-02-29');

    // Updating only name must preserve email & birth_date
    $this->actingAs($fuUser)
        ->patch(route('profile.update-info'), [
            'name' => 'Nama Diperbarui',
        ])
        ->assertRedirect(route('profile.show'));

    $fuUser->refresh();
    expect($fuUser->name)->toBe('Nama Diperbarui')
        ->and($fuUser->email)->toBe('fu.updated@historymaker.id')
        ->and($fuUser->birth_date?->toDateString())->toBe('2000-02-29');

    // 3. Compressed avatar upload, replacement, and deletion
    $this->actingAs($fuUser)
        ->post(route('profile.update-avatar'), [
            'avatar' => UploadedFile::fake()->image('avatar1.jpg', 1000, 800),
        ])
        ->assertRedirect(route('profile.show'));

    $fuUser->refresh();
    $firstPath = $fuUser->avatar_path;
    expect($firstPath)->not->toBeNull();
    Storage::disk('public')->assertExists((string) $firstPath);
    expect(Storage::disk('public')->size((string) $firstPath))->toBeLessThanOrEqual(80_000);

    $this->actingAs($fuUser)
        ->post(route('profile.update-avatar'), [
            'avatar' => UploadedFile::fake()->image('avatar2.png', 600, 900),
        ])
        ->assertRedirect(route('profile.show'));

    $fuUser->refresh();
    $secondPath = $fuUser->avatar_path;
    expect($secondPath)->not->toBeNull()
        ->and($secondPath)->not->toBe($firstPath);
    Storage::disk('public')->assertMissing((string) $firstPath);
    Storage::disk('public')->assertExists((string) $secondPath);

    $this->actingAs($fuUser)
        ->delete(route('profile.destroy-avatar'))
        ->assertRedirect(route('profile.show'));

    $fuUser->refresh();
    expect($fuUser->avatar_path)->toBeNull();
    Storage::disk('public')->assertMissing((string) $secondPath);

    // 4. Password update
    $this->actingAs($fuUser)
        ->put(route('profile.update-password'), [
            'current_password' => 'oldpassword123',
            'password' => 'newstrongpass123',
            'password_confirmation' => 'newstrongpass123',
        ])
        ->assertRedirect(route('profile.show'));

    expect(Hash::check('newstrongpass123', $fuUser->fresh()->password))->toBeTrue();
});

it('allows Head Depart FC to create Wilayah with an eligible Leader, assign another equal Leader, revoke, and reset password', function (): void {
    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $initialLeader = User::factory()->create([
        'wilayah_id' => null,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
    ]);
    $initialLeader->assignRole(AppRole::MemberFc->value);

    $formerRayonLeader = User::factory()->create([
        'wilayah_id' => null,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
    ]);
    $formerRayonLeader->syncRoles([AppRole::MemberFc->value, AppRole::FuTeam->value]);

    // 1. Create Wilayah connecting eligible former Rayon Leader
    $this->actingAs($head)
        ->post(route('head.wilayahs.store'), [
            'code' => 'WIL-9',
            'name' => 'Wilayah 9 — Ungaran',
            'region' => 'Ungaran',
            'color_token' => 'violet',
            'initial_leader_id' => $initialLeader->id,
        ])
        ->assertRedirect(route('head.dashboard'));

    $wilayah = Wilayah::query()->where('code', 'WIL-9')->firstOrFail();
    $initialLeader->refresh()->load('roles');

    expect($initialLeader->wilayah_id)->toBe($wilayah->id)
        ->and($initialLeader->hasAppRole(AppRole::LeaderWilayahFc))->toBeTrue()
        ->and($initialLeader->has_served_as_rayon_leader)->toBeTrue();

    // 2. Assign another eligible equal Leader Wilayah FC (must preserve FU Team multi-role)
    $this->actingAs($head)
        ->post(route('head.wilayahs.leaders.assign', $wilayah), [
            'leader_id' => $formerRayonLeader->id,
        ])
        ->assertRedirect();

    $formerRayonLeader->refresh()->load('roles');
    expect($formerRayonLeader->wilayah_id)->toBe($wilayah->id)
        ->and($formerRayonLeader->hasAppRole(AppRole::LeaderWilayahFc))->toBeTrue()
        ->and($formerRayonLeader->hasAppRole(AppRole::FuTeam))->toBeTrue();

    // 3. Generate 1-hour password reset link for Leader Wilayah
    $oldLeaderHash = (string) $initialLeader->fresh()->password;
    $this->actingAs($head)
        ->post(route('head.wilayahs.leaders.reset-password', [$wilayah, $initialLeader]))
        ->assertRedirect()
        ->assertSessionHas('activation_invite', fn (array $invite): bool => ($invite['purpose'] ?? null) === 'password_reset'
            && str_contains((string) ($invite['activation_url'] ?? ''), '/reset-password/'));

    expect($initialLeader->fresh()->password)->toBe($oldLeaderHash);

    // 4. Revoke Leader Wilayah gracefully back to Member FC (preserving FU Team)
    $this->actingAs($head)
        ->delete(route('head.wilayahs.leaders.revoke', [$wilayah, $formerRayonLeader]))
        ->assertRedirect();

    $formerRayonLeader->refresh()->load('roles');
    expect($formerRayonLeader->hasAppRole(AppRole::LeaderWilayahFc))->toBeFalse()
        ->and($formerRayonLeader->hasAppRole(AppRole::MemberFc))->toBeTrue()
        ->and($formerRayonLeader->hasAppRole(AppRole::FuTeam))->toBeTrue();
});

it('forbids Leader Rayon FC from creating or modifying Wilayahs or Rayons', function (): void {
    $wilayah = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $rayon = FamilyCare::query()->create(['wilayah_id' => $wilayah->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $leader = User::factory()->create(['wilayah_id' => $wilayah->id, 'family_care_id' => $rayon->id]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $this->actingAs($leader)
        ->post(route('head.wilayahs.store'), [
            'code' => 'WIL-10',
            'name' => 'Wilayah 10',
            'leader_mode' => 'none',
        ])
        ->assertForbidden();

    $this->actingAs($leader)
        ->post(route('wilayah.rayons.store'), [
            'wilayah_id' => $wilayah->id,
            'code' => 'FC-1B',
            'name' => 'Rayon 1B',
            'leader_mode' => 'none',
        ])
        ->assertForbidden();
});

it('normalizes international phone numbers and +62 08 typos, rotates remember_token on password reset/change, rejects corrupt avatars, and blocks passwordless existing leaders', function (): void {
    Storage::fake('public');

    // Phone normalization
    expect(PhoneNormalizer::normalize('+819012345678'))->toBe('819012345678')
        ->and(PhoneNormalizer::normalize('+62 0812-3456-7890'))->toBe('6281234567890');

    // Inactive user reset rotates remember_token and keeps is_whitelisted=false
    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $inactive = User::factory()->create([
        'is_active' => false,
        'is_whitelisted' => false,
        'remember_token' => 'old-token-123',
    ]);
    $inactive->assignRole(AppRole::MemberFc->value);

    app(ResetUserPasswordAction::class)->execute($inactive, 'newpassword99', $head);
    $inactive->refresh();

    expect($inactive->is_whitelisted)->toBeFalse()
        ->and($inactive->remember_token)->not->toBe('old-token-123');

    // Profile password change rotates remember_token
    $member = User::factory()->create([
        'password' => Hash::make('oldpass123'),
        'remember_token' => 'member-old-token',
    ]);
    $member->assignRole(AppRole::MemberFc->value);

    $this->actingAs($member)
        ->put(route('profile.update-password'), [
            'current_password' => 'oldpass123',
            'password' => 'newpass12345',
            'password_confirmation' => 'newpass12345',
        ])
        ->assertRedirect();

    expect($member->fresh()->remember_token)->not->toBe('member-old-token');

    // Corrupt image upload is rejected by validation (not stored raw)
    $corrupt = UploadedFile::fake()->createWithContent('bad.jpg', 'not-a-valid-image-content');
    $this->actingAs($member)
        ->post(route('profile.update-avatar'), ['avatar' => $corrupt])
        ->assertSessionHasErrors('avatar');

    expect($member->fresh()->avatar_path)->toBeNull();

    // attachExistingAsLeader rejects passwordless user
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $rayon = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $passwordless = User::factory()->participant()->create(['wilayah_id' => $wil->id, 'family_care_id' => $rayon->id, 'password' => null]);
    $passwordless->assignRole(AppRole::Participant->value);

    expect(fn () => app(CreateFamilyCareAction::class)->attachExistingAsLeader($rayon, $passwordless, $head))
        ->toThrow(ValidationException::class);
});
