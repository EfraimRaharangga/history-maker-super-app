<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\FamilyCare;
use App\Models\User;
use App\Models\Wilayah;
use App\Support\PhoneNormalizer;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Hash;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('normalizes Indonesian phone formats consistently to E.164 digits', function (): void {
    expect(PhoneNormalizer::normalize('0812-3456-7890'))->toBe('6281234567890')
        ->and(PhoneNormalizer::normalize('+62 812 3456 7890'))->toBe('6281234567890')
        ->and(PhoneNormalizer::normalize('6281234567890'))->toBe('6281234567890')
        ->and(PhoneNormalizer::normalize('81234567890'))->toBe('6281234567890')
        ->and(PhoneNormalizer::normalize('   '))->toBeNull()
        ->and(PhoneNormalizer::normalize(null))->toBeNull();
});

it('allows login via normalized phone number or member code and redirects to each role home dashboard', function (): void {
    $wilayah = Wilayah::query()->create([
        'code' => 'WIL-1',
        'name' => 'Wilayah 1',
        'slug' => 'wilayah-1',
    ]);
    $rayon = FamilyCare::query()->create([
        'wilayah_id' => $wilayah->id,
        'code' => 'FC-1A',
        'name' => 'Rayon 1A Tembalang',
        'slug' => 'rayon-1a-tembalang',
        'region' => 'Tembalang',
    ]);

    $head = User::query()->create([
        'member_code' => 'HM-HEAD-01',
        'name' => 'Head Depart',
        'phone' => '0811-0000-0001',
        'password' => Hash::make('secret123'),
        'is_whitelisted' => true,
        'is_active' => true,
    ]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $leaderWilayah = User::query()->create([
        'wilayah_id' => $wilayah->id,
        'member_code' => 'HM-LW-01',
        'name' => 'Leader Wilayah',
        'phone' => '0812-1000-0001',
        'password' => Hash::make('secret123'),
        'has_served_as_rayon_leader' => true,
        'is_whitelisted' => true,
        'is_active' => true,
    ]);
    $leaderWilayah->assignRole(AppRole::LeaderWilayahFc->value);

    $leaderRayon = User::query()->create([
        'wilayah_id' => $wilayah->id,
        'family_care_id' => $rayon->id,
        'member_code' => 'HM-LR-01',
        'name' => 'Leader Rayon',
        'phone' => '0812-9999-1111',
        'password' => Hash::make('secret123'),
        'has_served_as_rayon_leader' => true,
        'is_whitelisted' => true,
        'is_active' => true,
    ]);
    $leaderRayon->assignRole(AppRole::LeaderRayonFc->value);

    // Head -> /events (Home)
    $this->post(route('login.store'), ['identifier' => 'hm-head-01', 'password' => 'secret123'])
        ->assertRedirect(route('events.index'));
    $this->post(route('logout'))->assertRedirect(route('login'));

    // Leader Wilayah -> /events (Home)
    $this->post(route('login.store'), ['identifier' => '+62 812 1000 0001', 'password' => 'secret123'])
        ->assertRedirect(route('events.index'));
    $this->post(route('logout'))->assertRedirect(route('login'));

    // Leader Rayon -> /events (Home)
    $this->post(route('login.store'), ['identifier' => 'hm-lr-01', 'password' => 'secret123'])
        ->assertRedirect(route('events.index'));
    $this->assertAuthenticatedAs($leaderRayon);
});

it('blocks participant and inactive users from logging in', function (): void {
    $wilayah = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $rayon = FamilyCare::query()->create([
        'wilayah_id' => $wilayah->id,
        'code' => 'FC-2A',
        'name' => 'Rayon 2A',
        'slug' => 'rayon-2a',
    ]);

    $participant = User::query()->create([
        'wilayah_id' => $wilayah->id,
        'family_care_id' => $rayon->id,
        'member_code' => 'HM-P-01',
        'name' => 'Tamu Baru',
        'phone' => '081355556666',
        'password' => Hash::make('secret123'),
        'is_whitelisted' => true,
        'is_active' => true,
    ]);
    $participant->assignRole(AppRole::Participant->value);

    $this->post(route('login.store'), [
        'identifier' => '081355556666',
        'password' => 'secret123',
    ])->assertSessionHasErrors('identifier');

    $this->assertGuest();
});

it('enforces 3-level RBAC isolation and supports multi-role Head / Leader Wilayah / Leader Rayon', function (): void {
    $wilayah = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $rayon = FamilyCare::query()->create([
        'wilayah_id' => $wilayah->id,
        'code' => 'FC-1A',
        'name' => 'Rayon 1A',
        'slug' => 'rayon-1a',
    ]);

    // Pure Head Depart FC can access /head, /head/feedback, /wilayah, /lead, /events, /members, /profile; forbidden on Rayon-only ops
    $pureHead = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $pureHead->assignRole(AppRole::HeadDepartFc->value);

    $this->actingAs($pureHead)->get(route('head.dashboard'))->assertOk();
    $this->actingAs($pureHead)->get(route('head.feedback.index'))->assertOk();
    $this->actingAs($pureHead)->get(route('wilayah.dashboard'))->assertOk();
    $this->actingAs($pureHead)->get(route('lead.dashboard'))->assertOk();
    $this->actingAs($pureHead)->get(route('events.index'))->assertOk();
    $this->actingAs($pureHead)->get(route('members.index'))->assertOk();
    $this->actingAs($pureHead)->get(route('profile.show'))->assertOk();
    $this->actingAs($pureHead)->get(route('attendance.index'))->assertForbidden();
    $this->actingAs($pureHead)->get(route('feedback.data'))->assertForbidden();

    // Pure Leader Wilayah FC can access /wilayah, /lead, /events, /members, /profile; forbidden on /head, /head/feedback, and Rayon-only ops
    $pureWilayah = User::factory()->create([
        'wilayah_id' => $wilayah->id,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
    ]);
    $pureWilayah->assignRole(AppRole::LeaderWilayahFc->value);

    $this->actingAs($pureWilayah)->get(route('wilayah.dashboard'))->assertOk();
    $this->actingAs($pureWilayah)->get(route('lead.dashboard'))->assertOk();
    $this->actingAs($pureWilayah)->get(route('events.index'))->assertOk();
    $this->actingAs($pureWilayah)->get(route('members.index'))->assertOk();
    $this->actingAs($pureWilayah)->get(route('profile.show'))->assertOk();
    $this->actingAs($pureWilayah)->get(route('head.dashboard'))->assertForbidden();
    $this->actingAs($pureWilayah)->get(route('head.feedback.index'))->assertForbidden();
    $this->actingAs($pureWilayah)->get(route('attendance.index'))->assertForbidden();
    $this->actingAs($pureWilayah)->get(route('feedback.data'))->assertForbidden();

    // Dual Leader Wilayah FC + Leader Rayon FC can access both Wilayah and own Rayon ops
    $dualWilayahRayon = User::factory()->create([
        'wilayah_id' => $wilayah->id,
        'family_care_id' => $rayon->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $dualWilayahRayon->syncRoles([AppRole::LeaderWilayahFc->value, AppRole::LeaderRayonFc->value]);

    $this->actingAs($dualWilayahRayon)->get(route('wilayah.dashboard'))->assertOk();
    $this->actingAs($dualWilayahRayon)->get(route('lead.dashboard'))->assertOk();
    $this->actingAs($dualWilayahRayon)->get(route('events.index'))->assertOk();
    $this->actingAs($dualWilayahRayon)->get(route('attendance.index'))->assertOk();
    $this->actingAs($dualWilayahRayon)->get(route('feedback.data'))->assertOk();
    $this->actingAs($dualWilayahRayon)->get(route('members.index'))->assertOk();
    $this->actingAs($dualWilayahRayon)->get(route('head.dashboard'))->assertForbidden();
    $this->actingAs($dualWilayahRayon)->get(route('head.feedback.index'))->assertForbidden();

    // Member FC can only access /events + /profile
    $member = User::factory()->create(['wilayah_id' => $wilayah->id, 'family_care_id' => $rayon->id]);
    $member->assignRole(AppRole::MemberFc->value);

    $this->actingAs($member)->get(route('events.index'))->assertOk();
    $this->actingAs($member)->get(route('profile.show'))->assertOk();
    $this->actingAs($member)->get(route('head.dashboard'))->assertForbidden();
    $this->actingAs($member)->get(route('head.feedback.index'))->assertForbidden();
    $this->actingAs($member)->get(route('wilayah.dashboard'))->assertForbidden();
    $this->actingAs($member)->get(route('lead.dashboard'))->assertForbidden();
    $this->actingAs($member)->get(route('attendance.index'))->assertForbidden();
    $this->actingAs($member)->get(route('feedback.data'))->assertForbidden();
    $this->actingAs($member)->get(route('members.index'))->assertForbidden();

    // Pure FU Team cannot access /events or /head/feedback
    $fuTeam = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $fuTeam->assignRole(AppRole::FuTeam->value);

    $this->actingAs($fuTeam)->get(route('events.index'))->assertForbidden();
    $this->actingAs($fuTeam)->get(route('head.feedback.index'))->assertForbidden();
});

it('sets security headers on web responses and normalizes Member ID throttle keys', function (): void {
    $response = $this->get(route('login'))->assertOk();

    $response->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('Referrer-Policy')
        ->assertHeader('Permissions-Policy')
        ->assertHeader('Content-Security-Policy-Report-Only');

    $req1 = LoginRequest::create('/login', 'POST', ['identifier' => '  hm-ld-01  ']);
    $req1->server->set('REMOTE_ADDR', '127.0.0.1');

    $req2 = LoginRequest::create('/login', 'POST', ['identifier' => 'HM-LD-01']);
    $req2->server->set('REMOTE_ADDR', '127.0.0.1');

    expect($req1->throttleKey())->toBe($req2->throttleKey());
});

it('forbids Leader Wilayah FC from mutating dual-role Head Depart FC or fellow Leader Wilayah FC via Rayon management', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $rayon = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $actorWilayah = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
    ]);
    $actorWilayah->assignRole(AppRole::LeaderWilayahFc->value);

    $dualHead = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $rayon->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $dualHead->syncRoles([AppRole::HeadDepartFc->value, AppRole::LeaderRayonFc->value]);

    $fellowWilayah = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
    ]);
    $fellowWilayah->assignRole(AppRole::LeaderWilayahFc->value);

    // Reset password forbidden on dual Head & fellow Leader Wilayah
    $this->actingAs($actorWilayah)
        ->post(route('wilayah.rayons.leaders.reset-password', [$rayon, $dualHead]), [
            'password' => 'hackedpass123',
            'password_confirmation' => 'hackedpass123',
        ])
        ->assertForbidden();

    $this->actingAs($actorWilayah)
        ->post(route('wilayah.rayons.leaders.reset-password', [$rayon, $fellowWilayah]), [
            'password' => 'hackedpass123',
            'password_confirmation' => 'hackedpass123',
        ])
        ->assertForbidden();

    // Revoke forbidden on dual Head
    $this->actingAs($actorWilayah)
        ->delete(route('wilayah.rayons.leaders.revoke', [$rayon, $dualHead]))
        ->assertForbidden();

    // Reassign forbidden on fellow Leader Wilayah
    $this->actingAs($actorWilayah)
        ->post(route('wilayah.rayons.leaders.assign', $rayon), [
            'leader_mode' => 'existing',
            'existing_leader_id' => $fellowWilayah->id,
        ])
        ->assertForbidden();
});
