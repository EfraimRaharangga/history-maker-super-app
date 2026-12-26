<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Hash;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('enforces former Rayon Leader requirement when Head Depart FC promotes Leader Wilayah FC', function (): void {
    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $existingWilayah = Wilayah::query()->create(['code' => 'WIL-0', 'name' => 'Wilayah 0', 'slug' => 'wilayah-0']);
    $existingRayon = FamilyCare::query()->create(['wilayah_id' => $existingWilayah->id, 'code' => 'FC-0A', 'name' => 'Rayon 0A', 'slug' => 'rayon-0a']);

    $regularMember = User::factory()->create([
        'wilayah_id' => $existingWilayah->id,
        'family_care_id' => $existingRayon->id,
        'has_served_as_rayon_leader' => false,
    ]);
    $regularMember->assignRole(AppRole::MemberFc->value);

    // 1. Attempting to create a Wilayah assigning a regular Member FC who never led a Rayon must fail validation
    $this->actingAs($head)
        ->post(route('head.wilayahs.store'), [
            'code' => 'WIL-9',
            'name' => 'Wilayah 9 Ungaran',
            'region' => 'Ungaran',
            'color_token' => 'indigo',
            'initial_leader_id' => $regularMember->id,
        ])
        ->assertSessionHasErrors('leader_id');

    expect(Wilayah::query()->where('code', 'WIL-9')->exists())->toBeFalse();

    // 2. Grant bootstrap flag via Head Depart FC /members -> now eligible to lead Wilayah
    $this->actingAs($head)
        ->patch(route('members.update', $regularMember), [
            'name' => $regularMember->name,
            'role' => AppRole::MemberFc->value,
            'phone' => $regularMember->phone,
            'has_served_as_rayon_leader' => true,
            'is_active' => true,
        ])
        ->assertRedirect(route('members.index'));

    $regularMember->refresh();
    expect($regularMember->hasServedAsRayonLeader())->toBeTrue();

    // 3. Creating Wilayah now succeeds
    $this->actingAs($head)
        ->post(route('head.wilayahs.store'), [
            'code' => 'WIL-9',
            'name' => 'Wilayah 9 Ungaran',
            'region' => 'Ungaran',
            'color_token' => 'indigo',
            'initial_leader_id' => $regularMember->id,
        ])
        ->assertRedirect(route('head.dashboard'));

    $wilayah = Wilayah::query()->where('code', 'WIL-9')->firstOrFail();
    $regularMember->refresh()->load('roles');

    expect($regularMember->wilayah_id)->toBe($wilayah->id)
        ->and($regularMember->isLeaderWilayahFc())->toBeTrue()
        ->and(FamilyCareMembershipHistory::query()
            ->where('user_id', $regularMember->id)
            ->where('to_role', AppRole::LeaderWilayahFc->value)
            ->exists())->toBeTrue();
});

it('allows Leader Wilayah FC to create Rayons and manage leaders inside own Wilayah with strict cross-Wilayah isolation', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);

    $leaderWil1 = User::factory()->create([
        'wilayah_id' => $wil1->id,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
    ]);
    $leaderWil1->assignRole(AppRole::LeaderWilayahFc->value);

    $memberWil1 = User::factory()->create([
        'wilayah_id' => $wil1->id,
        'family_care_id' => null,
    ]);
    $memberWil1->syncRoles([AppRole::MemberFc->value, AppRole::FuTeam->value]);

    $rayonWil2 = FamilyCare::query()->create([
        'wilayah_id' => $wil2->id,
        'code' => 'FC-2A',
        'name' => 'Rayon 2A',
        'slug' => 'rayon-2a',
    ]);

    // 1. Leader Wilayah 1 creates a new Rayon with a new Leader Rayon FC
    $this->actingAs($leaderWil1)
        ->post(route('wilayah.rayons.store'), [
            'wilayah_id' => $wil1->id,
            'code' => 'FC-1A',
            'name' => 'Rayon 1A Tembalang',
            'region' => 'Tembalang',
            'color_token' => 'emerald',
            'leader_mode' => 'new',
            'new_leader_name' => 'Daniel Rayon',
            'new_leader_phone' => '0819-7777-8888',
            'new_leader_password' => 'rayonpass123',
        ])
        ->assertRedirect();

    $rayon1 = FamilyCare::query()->where('code', 'FC-1A')->firstOrFail();
    $newRayonLeader = User::query()->where('phone', '6281977778888')->firstOrFail();

    expect($rayon1->wilayah_id)->toBe($wil1->id)
        ->and($newRayonLeader->family_care_id)->toBe($rayon1->id)
        ->and($newRayonLeader->wilayah_id)->toBe($wil1->id)
        ->and($newRayonLeader->isLeaderRayonFc())->toBeTrue()
        ->and($newRayonLeader->has_served_as_rayon_leader)->toBeTrue()
        ->and($rayon1->eventTypes()->count())->toBe(2);

    // 2. Leader Wilayah 1 promotes existing Member FC + FU Team to Leader Rayon FC (multi-role preserved)
    $this->actingAs($leaderWil1)
        ->post(route('wilayah.rayons.leaders.assign', $rayon1), [
            'leader_mode' => 'existing',
            'existing_leader_id' => $memberWil1->id,
        ])
        ->assertRedirect();

    $memberWil1->refresh()->load('roles');
    expect($memberWil1->isLeaderRayonFc())->toBeTrue()
        ->and($memberWil1->isFuTeam())->toBeTrue()
        ->and($memberWil1->has_served_as_rayon_leader)->toBeTrue();

    // 3. Leader Wilayah 1 resets Leader Rayon password
    $this->actingAs($leaderWil1)
        ->post(route('wilayah.rayons.leaders.reset-password', [$rayon1, $newRayonLeader]), [
            'password' => 'newrayonpass99',
            'password_confirmation' => 'newrayonpass99',
        ])
        ->assertRedirect();
    expect(Hash::check('newrayonpass99', $newRayonLeader->fresh()->password))->toBeTrue();

    // 4. Cross-Wilayah isolation: Leader Wilayah 1 CANNOT edit Rayon in Wilayah 2 or assign leader there
    $this->actingAs($leaderWil1)
        ->patch(route('wilayah.rayons.update', $rayonWil2), [
            'code' => 'FC-2A',
            'name' => 'Hijacked',
            'is_active' => true,
        ])
        ->assertForbidden();

    // 5. Leader Wilayah 1 CANNOT access /head or mutate Wilayahs
    $this->actingAs($leaderWil1)->get(route('head.dashboard'))->assertForbidden();
    $this->actingAs($leaderWil1)->post(route('head.wilayahs.store'), [
        'code' => 'WIL-HACK',
        'name' => 'Hack',
        'leader_mode' => 'none',
    ])->assertForbidden();
});
