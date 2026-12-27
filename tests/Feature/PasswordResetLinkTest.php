<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Models\AccountInvitation;
use App\Models\FamilyCare;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('creates a SHA-256 hashed 1-hour reset link from /members, /head, and /wilayah without changing old password or sessions prematurely', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $rayon = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $leaderWilayah = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
        'password' => Hash::make('wilayahold123'),
        'remember_token' => 'wil-remember-old',
    ]);
    $leaderWilayah->assignRole(AppRole::LeaderWilayahFc->value);

    $leaderRayon = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $rayon->id,
        'has_served_as_rayon_leader' => true,
        'password' => Hash::make('rayonold123'),
        'remember_token' => 'ray-remember-old',
    ]);
    $leaderRayon->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $rayon->id,
        'password' => Hash::make('memberold123'),
        'remember_token' => 'mem-remember-old',
    ]);
    $member->assignRole(AppRole::MemberFc->value);

    // 1. /head creates reset link for Leader Wilayah
    $this->actingAs($head)
        ->post(route('head.wilayahs.leaders.reset-password', [$wil, $leaderWilayah]))
        ->assertRedirect()
        ->assertSessionHas('activation_invite');

    $wilPayload = session('activation_invite');
    $wilRawToken = basename((string) parse_url((string) $wilPayload['activation_url'], PHP_URL_PATH));
    $wilInvite = AccountInvitation::query()->where('user_id', $leaderWilayah->id)->firstOrFail();

    expect($wilPayload['purpose'])->toBe(AccountInvitation::PURPOSE_PASSWORD_RESET)
        ->and($wilPayload['validity_label'])->toBe('1 jam')
        ->and($wilInvite->purpose)->toBe(AccountInvitation::PURPOSE_PASSWORD_RESET)
        ->and($wilInvite->token_hash)->toBe(AccountInvitation::hashToken($wilRawToken))
        ->and($wilInvite->token_hash)->not->toBe($wilRawToken)
        ->and($wilInvite->expires_at->diffInMinutes(now(), true))->toBeLessThanOrEqual(61)
        ->and(Hash::check('wilayahold123', (string) $leaderWilayah->fresh()->password))->toBeTrue()
        ->and($leaderWilayah->fresh()->remember_token)->toBe('wil-remember-old');

    // 2. /wilayah creates reset link for Leader Rayon
    $this->actingAs($leaderWilayah)
        ->post(route('wilayah.rayons.leaders.reset-password', [$rayon, $leaderRayon]))
        ->assertRedirect()
        ->assertSessionHas('activation_invite');
    expect(AccountInvitation::query()->where('user_id', $leaderRayon->id)->where('purpose', AccountInvitation::PURPOSE_PASSWORD_RESET)->exists())->toBeTrue()
        ->and(Hash::check('rayonold123', (string) $leaderRayon->fresh()->password))->toBeTrue();

    // 3. /members creates reset link for Member FC, and regenerating invalidates the first token
    $this->actingAs($leaderRayon)
        ->post(route('members.reset-password', $member))
        ->assertRedirect();
    $firstMemberToken = basename((string) parse_url((string) session('activation_invite')['activation_url'], PHP_URL_PATH));

    $this->actingAs($leaderRayon)
        ->post(route('members.reset-password', $member))
        ->assertRedirect();
    $secondMemberToken = basename((string) parse_url((string) session('activation_invite')['activation_url'], PHP_URL_PATH));

    expect($secondMemberToken)->not->toBe($firstMemberToken)
        ->and(AccountInvitation::query()->where('user_id', $member->id)->count())->toBe(1)
        ->and(Hash::check('memberold123', (string) $member->fresh()->password))->toBeTrue();
});

it('isolates activation and password_reset token purposes strictly', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $rayon = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $pending = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $rayon->id,
        'password' => null,
        'is_whitelisted' => true,
        'is_active' => true,
    ]);
    $pending->assignRole(AppRole::MemberFc->value);

    $active = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $rayon->id,
        'password' => Hash::make('oldpass123'),
        'is_whitelisted' => true,
        'is_active' => true,
    ]);
    $active->assignRole(AppRole::MemberFc->value);

    $activationRaw = str_repeat('b', 48);
    AccountInvitation::query()->create([
        'user_id' => $pending->id,
        'purpose' => AccountInvitation::PURPOSE_ACTIVATION,
        'token_hash' => AccountInvitation::hashToken($activationRaw),
        'expires_at' => now()->addDay(),
    ]);

    $resetRaw = str_repeat('c', 48);
    AccountInvitation::query()->create([
        'user_id' => $active->id,
        'purpose' => AccountInvitation::PURPOSE_PASSWORD_RESET,
        'token_hash' => AccountInvitation::hashToken($resetRaw),
        'expires_at' => now()->addHour(),
    ]);

    // Activation token rejected on /reset-password/{token}
    $this->get(route('password-reset.show', ['token' => $activationRaw]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Auth/ResetPasswordLink')
            ->where('state', 'invalid')
            ->where('reason', 'invalid')
        );

    // Password reset token rejected on /activate/{token}
    $this->get(route('activation.show', ['token' => $resetRaw]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Auth/ActivateAccount')
            ->where('state', 'invalid')
            ->where('reason', 'invalid')
        );
});

it('completes reset link flow, rotates remember_token, auto-logs in, rejects expired/reused tokens, and handles logged-in conflict', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $rayon = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $leader = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $rayon->id, 'has_served_as_rayon_leader' => true]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $rayon->id,
        'password' => Hash::make('oldpass123'),
        'remember_token' => 'old-remember-token',
    ]);
    $member->assignRole(AppRole::MemberFc->value);

    $this->actingAs($leader)->post(route('members.reset-password', $member))->assertRedirect();
    $rawToken = basename((string) parse_url((string) session('activation_invite')['activation_url'], PHP_URL_PATH));

    // Logged-in conflict does not leak target details
    $this->actingAs($leader)
        ->get(route('password-reset.show', ['token' => $rawToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Auth/ResetPasswordLink')
            ->where('state', 'authenticated_conflict')
            ->where('currentUserName', $leader->name)
            ->missing('account')
        );

    auth()->logout();

    // Guest sees valid form
    $this->get(route('password-reset.show', ['token' => $rawToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Auth/ResetPasswordLink')
            ->where('state', 'valid')
            ->where('account.name', $member->name)
        );

    // Submit reset
    $this->post(route('password-reset.store', ['token' => $rawToken]), [
        'password' => 'barusekali99',
        'password_confirmation' => 'barusekali99',
    ])->assertRedirect(route('events.index'));

    $this->assertAuthenticatedAs($member);
    $member->refresh();
    $invitation = AccountInvitation::query()->where('user_id', $member->id)->firstOrFail();

    expect(Hash::check('barusekali99', (string) $member->password))->toBeTrue()
        ->and($member->remember_token)->not->toBe('old-remember-token')
        ->and($invitation->used_at)->not->toBeNull();

    // Reuse rejected
    auth()->logout();
    $this->get(route('password-reset.show', ['token' => $rawToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('state', 'invalid')
            ->where('reason', 'used')
        );

    $this->post(route('password-reset.store', ['token' => $rawToken]), [
        'password' => 'hijackpass99',
        'password_confirmation' => 'hijackpass99',
    ])->assertRedirect(route('password-reset.show', ['token' => $rawToken]));
    expect(Hash::check('barusekali99', (string) $member->fresh()->password))->toBeTrue();

    // Expired (> 1h) rejected
    $expiredRaw = str_repeat('d', 48);
    AccountInvitation::query()->create([
        'user_id' => $member->id,
        'purpose' => AccountInvitation::PURPOSE_PASSWORD_RESET,
        'token_hash' => AccountInvitation::hashToken($expiredRaw),
        'expires_at' => now()->subMinute(),
    ]);

    $this->get(route('password-reset.show', ['token' => $expiredRaw]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('state', 'invalid')
            ->where('reason', 'expired')
        );

    $this->post(route('password-reset.store', ['token' => $expiredRaw]), [
        'password' => 'expiredpass99',
        'password_confirmation' => 'expiredpass99',
    ])->assertRedirect(route('password-reset.show', ['token' => $expiredRaw]));
    expect(Hash::check('barusekali99', (string) $member->fresh()->password))->toBeTrue();
});

it('enforces RBAC and active/activated guards when creating reset links', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $r2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);

    $leader1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $leader1->assignRole(AppRole::LeaderRayonFc->value);

    $memberR2 = User::factory()->create(['wilayah_id' => $wil2->id, 'family_care_id' => $r2->id]);
    $memberR2->assignRole(AppRole::MemberFc->value);

    $inactiveR1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'is_active' => false]);
    $inactiveR1->assignRole(AppRole::MemberFc->value);

    $unactivatedR1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'password' => null]);
    $unactivatedR1->assignRole(AppRole::MemberFc->value);

    $this->actingAs($leader1)->post(route('members.reset-password', $memberR2))->assertForbidden();
    $this->actingAs($leader1)->post(route('members.reset-password', $inactiveR1))->assertForbidden();
    $this->actingAs($leader1)->post(route('members.reset-password', $unactivatedR1))->assertForbidden();
});
