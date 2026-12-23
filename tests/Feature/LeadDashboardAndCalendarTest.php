<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Models\FamilyCare;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('locks Leader Rayon FC to their own Rayon, handles Feb 29 leap-year birthdays, omits star rating, and toggles participant birthdays', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $fc2 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1B', 'name' => 'Rayon 1B', 'slug' => 'rayon-1b']);

    $leader1 = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc1->id,
        'birth_date' => '2000-02-29',
    ]);
    $leader1->assignRole(AppRole::LeaderRayonFc->value);

    $participant1 = User::factory()->participant()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc1->id,
        'birth_date' => '2003-02-14',
    ]);
    $participant1->assignRole(AppRole::Participant->value);

    $this->actingAs($leader1)
        ->get(route('lead.dashboard', [
            'fc_id' => $fc2->id,
            'calendar_month' => '2026-02',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Lead/Dashboard')
            ->where('selectedFamilyCare.id', $fc1->id)
            ->where('canSwitchFamilyCare', false)
            ->missing('ratingSeries')
            ->has('calendarEvents', 1)
            ->where('calendarEvents.0.date', '2026-02-28')
        );

    $this->actingAs($leader1)
        ->get(route('lead.dashboard', [
            'calendar_month' => '2026-02',
            'show_participant_birthdays' => '1',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Lead/Dashboard')
            ->has('calendarEvents', 2)
        );
});

it('allows Leader Wilayah FC to switch Rayons in own Wilayah and Head Depart FC to switch any Rayon', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $fc1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $fc1b = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1B', 'name' => 'Rayon 1B', 'slug' => 'rayon-1b']);
    $fc2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);

    $leaderWil1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => null]);
    $leaderWil1->assignRole(AppRole::LeaderWilayahFc->value);

    // Leader Wilayah 1 only sees Rayons inside Wilayah 1
    $this->actingAs($leaderWil1)
        ->get(route('lead.dashboard', ['fc_id' => $fc1b->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Lead/Dashboard')
            ->where('selectedFamilyCare.id', $fc1b->id)
            ->where('canSwitchFamilyCare', true)
            ->has('familyCareOptions', 2)
        );

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $this->actingAs($head)
        ->get(route('lead.dashboard', ['fc_id' => $fc2->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Lead/Dashboard')
            ->where('selectedFamilyCare.id', $fc2->id)
            ->where('canSwitchFamilyCare', true)
            ->has('familyCareOptions', 3)
        );
});
