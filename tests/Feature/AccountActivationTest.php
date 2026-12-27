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

it('creates a Member FC via the simplified form without password/email/birth_date/joined_at/is_active and issues a hashed 24h invitation link', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $leader = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $response = $this->actingAs($leader)
        ->post(route('members.store'), [
            'name' => 'Budi Santoso',
            'phone' => '0812-3456-7890',
            'role' => AppRole::MemberFc->value,
        ]);

    $response->assertRedirect(route('members.index'))
        ->assertSessionHas('activation_invite');

    $invitePayload = session('activation_invite');
    expect($invitePayload)->toBeArray()
        ->and($invitePayload['activation_url'])->toContain('/activate/')
        ->and($invitePayload['whatsapp_url'])->toContain('https://wa.me/6281234567890');

    $rawToken = basename((string) parse_url((string) $invitePayload['activation_url'], PHP_URL_PATH));

    $created = User::query()->where('phone', '6281234567890')->firstOrFail();
    expect($created->password)->toBeNull()
        ->and($created->is_active)->toBeTrue()
        ->and($created->is_whitelisted)->toBeTrue()
        ->and($created->joined_at?->toDateString())->toBe(now()->toDateString())
        ->and($created->isPendingActivation())->toBeTrue();

    $invitation = AccountInvitation::query()->where('user_id', $created->id)->firstOrFail();
    expect($invitation->token_hash)->toBe(AccountInvitation::hashToken($rawToken))
        ->and($invitation->token_hash)->not->toBe($rawToken)
        ->and($invitation->used_at)->toBeNull()
        ->and($invitation->expires_at->isFuture())->toBeTrue()
        ->and($invitation->expires_at->diffInHours(now(), true))->toBeLessThanOrEqual(25);
});

it('does not create an activation link when adding a Participant', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $leader = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $this->actingAs($leader)
        ->post(route('members.store'), [
            'name' => 'Tamu Baru',
            'role' => AppRole::Participant->value,
            'phone' => '',
        ])
        ->assertRedirect(route('members.index'))
        ->assertSessionMissing('activation_invite');

    $participant = User::query()->where('name', 'Tamu Baru')->firstOrFail();
    expect($participant->password)->toBeNull()
        ->and($participant->is_whitelisted)->toBeFalse()
        ->and($participant->is_active)->toBeTrue()
        ->and(AccountInvitation::query()->where('user_id', $participant->id)->exists())->toBeFalse();
});

it('enforces contextual has_served_as_rayon_leader only for Head Depart FC creating Leader Wilayah FC', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $leaderRayon = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $leaderRayon->assignRole(AppRole::LeaderRayonFc->value);

    // 1. Leader Rayon FC cannot spoof has_served_as_rayon_leader when creating Member FC
    $this->actingAs($leaderRayon)
        ->post(route('members.store'), [
            'name' => 'Member Spoof',
            'role' => AppRole::MemberFc->value,
            'phone' => '081900010001',
            'has_served_as_rayon_leader' => true,
        ])
        ->assertRedirect(route('members.index'));
    expect(User::query()->where('phone', '6281900010001')->firstOrFail()->has_served_as_rayon_leader)->toBeFalse();

    // 2. Head creating Member FC ignores has_served_as_rayon_leader on store
    $this->actingAs($head)
        ->post(route('members.store'), [
            'name' => 'Member Biasa',
            'role' => AppRole::MemberFc->value,
            'wilayah_id' => $wil->id,
            'family_care_id' => $r1->id,
            'phone' => '081900010002',
            'has_served_as_rayon_leader' => true,
        ])
        ->assertRedirect(route('members.index'));
    expect(User::query()->where('phone', '6281900010002')->firstOrFail()->has_served_as_rayon_leader)->toBeFalse();

    // 3. Head creating Leader Wilayah FC without confirmation fails validation
    $this->actingAs($head)
        ->post(route('members.store'), [
            'name' => 'Calon Wilayah Tanpa Konfirmasi',
            'role' => AppRole::LeaderWilayahFc->value,
            'wilayah_id' => $wil->id,
            'phone' => '081900010003',
            'has_served_as_rayon_leader' => false,
        ])
        ->assertSessionHasErrors('has_served_as_rayon_leader');

    // 4. Head creating Leader Wilayah FC with confirmation succeeds and issues activation link
    $this->actingAs($head)
        ->post(route('members.store'), [
            'name' => 'Calon Wilayah Sah',
            'role' => AppRole::LeaderWilayahFc->value,
            'wilayah_id' => $wil->id,
            'phone' => '081900010004',
            'has_served_as_rayon_leader' => true,
        ])
        ->assertRedirect(route('members.index'))
        ->assertSessionHas('activation_invite');

    $leaderWilayah = User::query()->where('phone', '6281900010004')->firstOrFail();
    expect($leaderWilayah->isLeaderWilayahFc())->toBeTrue()
        ->and($leaderWilayah->has_served_as_rayon_leader)->toBeTrue()
        ->and($leaderWilayah->password)->toBeNull();
});

it('automatically generates a 24h activation link when promoting a Participant to Member FC via edit without password', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $leader = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $participant = User::factory()->participant()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'phone' => '6281900020001',
    ]);
    $participant->assignRole(AppRole::Participant->value);

    $this->actingAs($leader)
        ->patch(route('members.update', $participant), [
            'name' => $participant->name,
            'role' => AppRole::MemberFc->value,
            'phone' => '081900020001',
            'is_active' => true,
        ])
        ->assertRedirect(route('members.index'))
        ->assertSessionHas('activation_invite');

    $participant->refresh()->load('roles');
    expect($participant->isMemberFc())->toBeTrue()
        ->and($participant->is_whitelisted)->toBeTrue()
        ->and($participant->password)->toBeNull()
        ->and(AccountInvitation::query()->where('user_id', $participant->id)->whereNull('used_at')->exists())->toBeTrue();
});

it('activates account in one step, saves password/birth_date/email, auto-logs in, and rejects reused or expired tokens', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $leader = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $this->actingAs($leader)->post(route('members.store'), [
        'name' => 'Siti Aminah',
        'phone' => '081900030001',
        'role' => AppRole::MemberFc->value,
    ]);

    $rawToken = basename((string) parse_url((string) session('activation_invite')['activation_url'], PHP_URL_PATH));
    $user = User::query()->where('phone', '6281900030001')->firstOrFail();

    // Logged-in user visiting activation URL gets authenticated_conflict without target leak
    $this->actingAs($leader)
        ->get(route('activation.show', ['token' => $rawToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Auth/ActivateAccount')
            ->where('state', 'authenticated_conflict')
            ->where('currentUserName', $leader->name)
            ->missing('account')
        );

    auth()->logout();

    // Guest visiting valid token sees personal greeting
    $this->get(route('activation.show', ['token' => $rawToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Auth/ActivateAccount')
            ->where('state', 'valid')
            ->where('account.name', 'Siti Aminah')
            ->where('account.rayon_name', 'Rayon 1A')
        );

    // Submit activation form
    $this->post(route('activation.store', ['token' => $rawToken]), [
        'password' => 'rahasia1234',
        'password_confirmation' => 'rahasia1234',
        'birth_date' => '2001-05-12',
        'email' => 'SITI@Example.com',
    ])->assertRedirect(route('events.index'));

    $this->assertAuthenticatedAs($user);

    $user->refresh();
    $invitation = AccountInvitation::query()->where('user_id', $user->id)->firstOrFail();

    expect(Hash::check('rahasia1234', (string) $user->password))->toBeTrue()
        ->and($user->birth_date?->toDateString())->toBe('2001-05-12')
        ->and($user->email)->toBe('siti@example.com')
        ->and($invitation->used_at)->not->toBeNull();

    // Reusing used token fails
    auth()->logout();
    $this->get(route('activation.show', ['token' => $rawToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Auth/ActivateAccount')
            ->where('state', 'invalid')
            ->where('reason', 'used')
        );

    $this->post(route('activation.store', ['token' => $rawToken]), [
        'password' => 'hackedpass99',
        'password_confirmation' => 'hackedpass99',
    ])->assertRedirect(route('activation.show', ['token' => $rawToken]));

    expect(Hash::check('rahasia1234', (string) $user->fresh()->password))->toBeTrue();
    $this->assertGuest();

    // Expired token (> 24h) is rejected
    $expiredUser = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'password' => null,
        'is_whitelisted' => true,
        'is_active' => true,
    ]);
    $expiredUser->assignRole(AppRole::MemberFc->value);

    $expiredRaw = str_repeat('a', 48);
    AccountInvitation::query()->create([
        'user_id' => $expiredUser->id,
        'token_hash' => AccountInvitation::hashToken($expiredRaw),
        'expires_at' => now()->subMinute(),
        'created_by' => $leader->id,
    ]);

    $this->get(route('activation.show', ['token' => $expiredRaw]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Auth/ActivateAccount')
            ->where('state', 'invalid')
            ->where('reason', 'expired')
        );

    $this->post(route('activation.store', ['token' => $expiredRaw]), [
        'password' => 'newpass1234',
        'password_confirmation' => 'newpass1234',
    ])->assertRedirect(route('activation.show', ['token' => $expiredRaw]));

    expect($expiredUser->fresh()->password)->toBeNull();
});

it('invalidates the old token when regenerating an activation link and enforces RBAC scope and pending_activation filter', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $r2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);

    $leader1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $leader1->assignRole(AppRole::LeaderRayonFc->value);

    $leader2 = User::factory()->create(['wilayah_id' => $wil2->id, 'family_care_id' => $r2->id, 'has_served_as_rayon_leader' => true]);
    $leader2->assignRole(AppRole::LeaderRayonFc->value);

    // Create pending member in Rayon 1
    $this->actingAs($leader1)->post(route('members.store'), [
        'name' => 'Pending Member',
        'phone' => '081900040001',
        'role' => AppRole::MemberFc->value,
    ]);

    $firstToken = basename((string) parse_url((string) session('activation_invite')['activation_url'], PHP_URL_PATH));
    $pending = User::query()->where('phone', '6281900040001')->firstOrFail();

    // Filter pending_activation shows the member
    $this->actingAs($leader1)
        ->get(route('members.index', ['status' => 'pending_activation']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Members/Index')
            ->has('members', 1)
            ->where('members.0.id', $pending->id)
            ->where('members.0.is_pending_activation', true)
            ->where('members.0.can_regenerate_activation', true)
            ->where('members.0.can_reset_password', false)
        );

    // Cross-Rayon leader CANNOT regenerate link (403)
    $this->actingAs($leader2)
        ->post(route('members.activation-link', $pending))
        ->assertForbidden();

    // Same-Rayon leader regenerates link -> old token invalidated
    $this->actingAs($leader1)
        ->post(route('members.activation-link', $pending))
        ->assertRedirect(route('members.index'))
        ->assertSessionHas('activation_invite');

    $secondToken = basename((string) parse_url((string) session('activation_invite')['activation_url'], PHP_URL_PATH));
    expect($secondToken)->not->toBe($firstToken)
        ->and(AccountInvitation::query()->where('user_id', $pending->id)->count())->toBe(1);

    auth()->logout();

    $this->get(route('activation.show', ['token' => $firstToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('state', 'invalid'));

    $this->get(route('activation.show', ['token' => $secondToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('state', 'valid'));

    // Cannot regenerate link for already activated member or Participant
    $activeMember = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $activeMember->assignRole(AppRole::MemberFc->value);
    $participant = User::factory()->participant()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $participant->assignRole(AppRole::Participant->value);

    $this->actingAs($leader1)
        ->post(route('members.activation-link', $activeMember))
        ->assertForbidden();

    $this->actingAs($leader1)
        ->post(route('members.activation-link', $participant))
        ->assertForbidden();
});
