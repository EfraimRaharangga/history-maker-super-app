<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\EventStatus;
use App\Enums\MembershipChangeReason;
use App\Models\Event;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('aggregates across Wilayahs with COUNT(DISTINCT), excludes Draft events from Top 5, and handles dual roles accurately', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $r2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);
    $t1 = EventType::query()->create(['family_care_id' => $r1->id, 'name' => 'Regular']);
    $t2 = EventType::query()->create(['family_care_id' => $r2->id, 'name' => 'Regular']);

    // Dual-role Head Depart FC + Leader Rayon FC 1A (must count ONCE in official members, ONCE in Rayon leaders)
    $dualHead = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $dualHead->syncRoles([AppRole::HeadDepartFc->value, AppRole::LeaderRayonFc->value]);

    // Multi-role Leader Wilayah 2 + FU Team (must count ONCE in official members, ONCE in Wilayah leaders)
    $dualWilayah = User::factory()->create([
        'wilayah_id' => $wil2->id,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
    ]);
    $dualWilayah->syncRoles([AppRole::LeaderWilayahFc->value, AppRole::FuTeam->value]);

    // Participant in Rayon 1A (must NOT be counted in total_official_members)
    $participant = User::factory()->participant()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $participant->assignRole(AppRole::Participant->value);

    $thisMonth = now()->format('Y-m');

    // Rayon 1A: 2 Draft events (excluded) + 1 Done meet
    Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $t1->id,
        'title' => 'Draft 1',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->startOfMonth()->addDays(2),
    ]);
    Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $t1->id,
        'title' => 'Draft 2',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->startOfMonth()->addDays(3),
    ]);
    Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $t1->id,
        'title' => 'Done Rayon 1A',
        'status' => EventStatus::Done,
        'scheduled_at' => now()->startOfMonth()->addDays(4),
    ]);

    // Rayon 2A: 2 Done meets -> Wilayah 2 must rank #1 in Top 5
    Event::query()->create([
        'family_care_id' => $r2->id,
        'event_type_id' => $t2->id,
        'title' => 'Done Rayon 2A #1',
        'status' => EventStatus::Done,
        'scheduled_at' => now()->startOfMonth()->addDays(1),
    ]);
    Event::query()->create([
        'family_care_id' => $r2->id,
        'event_type_id' => $t2->id,
        'title' => 'Done Rayon 2A #2',
        'status' => EventStatus::Done,
        'scheduled_at' => now()->startOfMonth()->addDays(5),
    ]);

    $this->actingAs($dualHead)
        ->get(route('head.dashboard', ['month' => $thisMonth]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Head/Dashboard')
            ->where('kpis.total_active_wilayahs', 2)
            ->where('kpis.total_active_rayons', 2)
            ->where('kpis.total_active_leaders', 2)
            ->where('kpis.total_official_members', 2) // dualHead + dualWilayah (NO double counting, NO participant)
            ->has('wilayahs', 2)
            ->has('yearlyMeetsSeries', 12)
            ->where('top5Wilayahs.0.code', 'WIL-2')
            ->where('top5Wilayahs.0.meets_count', 2)
            ->where('top5Wilayahs.1.code', 'WIL-1')
            ->where('top5Wilayahs.1.meets_count', 1)
        );
});

it('counts only Joined and Promoted in member growth series and handles invalid month safely', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $rayon = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $user = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $rayon->id]);
    $user->assignRole(AppRole::MemberFc->value);

    $today = now()->toDateString();
    FamilyCareMembershipHistory::query()->create([
        'user_id' => $user->id,
        'wilayah_id' => $wil->id,
        'family_care_id' => $rayon->id,
        'from_role' => null,
        'to_role' => AppRole::MemberFc->value,
        'reason' => MembershipChangeReason::Joined,
        'effective_date' => $today,
        'changed_by' => $head->id,
    ]);
    FamilyCareMembershipHistory::query()->create([
        'user_id' => $user->id,
        'wilayah_id' => $wil->id,
        'family_care_id' => $rayon->id,
        'from_role' => AppRole::MemberFc->value,
        'to_role' => AppRole::MemberFc->value,
        'reason' => MembershipChangeReason::Transferred,
        'effective_date' => $today,
        'changed_by' => $head->id,
    ]);
    FamilyCareMembershipHistory::query()->create([
        'user_id' => $user->id,
        'wilayah_id' => $wil->id,
        'family_care_id' => $rayon->id,
        'from_role' => AppRole::LeaderRayonFc->value,
        'to_role' => AppRole::MemberFc->value,
        'reason' => MembershipChangeReason::LeaderRevoked,
        'effective_date' => $today,
        'changed_by' => $head->id,
    ]);

    $this->actingAs($head)
        ->get(route('head.dashboard', ['month' => '2026-99']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Head/Dashboard')
            ->where('memberGrowthPerWilayahSeries.0.added_count', 1)
        );
});
