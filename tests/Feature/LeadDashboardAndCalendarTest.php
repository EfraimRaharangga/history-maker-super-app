<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\EventStatus;
use App\Models\Event;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\User;
use App\Models\Wilayah;
use App\Services\FamilyCare\CalendarFeedService;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('removes duplicate calendar props from /head, /wilayah, and /lead dashboards', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $leaderWil = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
    ]);
    $leaderWil->assignRole(AppRole::LeaderWilayahFc->value);

    $leaderRayon = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc1->id,
    ]);
    $leaderRayon->assignRole(AppRole::LeaderRayonFc->value);

    $this->actingAs($head)
        ->get(route('head.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Head/Dashboard')
            ->missing('calendarEvents')
            ->missing('calendarMonth')
        );

    $this->actingAs($leaderWil)
        ->get(route('wilayah.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Wilayah/Dashboard')
            ->missing('calendarEvents')
            ->missing('calendarMonth')
        );

    $this->actingAs($leaderRayon)
        ->get(route('lead.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Lead/Dashboard')
            ->missing('calendarEvents')
            ->missing('calendarMonth')
            ->missing('ratingSeries')
        );
});

it('serves unified dynamic calendar on /events for Head, Leader Wilayah, and Leader Rayon, and blog-only view for Member FC', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $fc1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $fc1b = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1B', 'name' => 'Rayon 1B', 'slug' => 'rayon-1b']);
    $fc2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);

    $t1 = EventType::query()->create(['family_care_id' => $fc1->id, 'name' => 'Regular FC']);
    $t1b = EventType::query()->create(['family_care_id' => $fc1b->id, 'name' => 'Regular FC']);
    $t2 = EventType::query()->create(['family_care_id' => $fc2->id, 'name' => 'Regular FC']);

    $leader1 = User::factory()->create([
        'wilayah_id' => $wil1->id,
        'family_care_id' => $fc1->id,
        'birth_date' => '2000-02-29',
    ]);
    $leader1->assignRole(AppRole::LeaderRayonFc->value);

    $participant1 = User::factory()->participant()->create([
        'wilayah_id' => $wil1->id,
        'family_care_id' => $fc1->id,
        'birth_date' => '2003-02-14',
    ]);
    $participant1->assignRole(AppRole::Participant->value);

    $member1 = User::factory()->create([
        'wilayah_id' => $wil1->id,
        'family_care_id' => $fc1->id,
    ]);
    $member1->assignRole(AppRole::MemberFc->value);

    $leaderWil1 = User::factory()->create([
        'wilayah_id' => $wil1->id,
        'family_care_id' => null,
        'has_served_as_rayon_leader' => true,
    ]);
    $leaderWil1->assignRole(AppRole::LeaderWilayahFc->value);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $draft1 = Event::query()->create([
        'family_care_id' => $fc1->id,
        'event_type_id' => $t1->id,
        'title' => 'Draft Rayon 1A',
        'status' => EventStatus::Draft,
        'scheduled_at' => '2026-02-10 19:00:00',
    ]);
    $pub1 = Event::query()->create([
        'family_care_id' => $fc1->id,
        'event_type_id' => $t1->id,
        'title' => 'Published Rayon 1A',
        'status' => EventStatus::Published,
        'scheduled_at' => '2026-02-12 19:00:00',
        'description' => 'Renungan tentang bertumbuh bersama di dalam komunitas sel.',
    ]);
    $pub1b = Event::query()->create([
        'family_care_id' => $fc1b->id,
        'event_type_id' => $t1b->id,
        'title' => 'Published Rayon 1B',
        'status' => EventStatus::Published,
        'scheduled_at' => '2026-02-15 19:00:00',
    ]);
    $pub2 = Event::query()->create([
        'family_care_id' => $fc2->id,
        'event_type_id' => $t2->id,
        'title' => 'Published Rayon 2A',
        'status' => EventStatus::Published,
        'scheduled_at' => '2026-02-18 19:00:00',
    ]);

    // 1. Leader Rayon 1A: sees own Draft + Published + Feb 29->28 leap-year birthday
    $this->actingAs($leader1)
        ->get(route('events.index', ['calendar_month' => '2026-02']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Events/Index')
            ->where('viewerScope', 'rayon')
            ->where('showCalendar', true)
            ->where('canShowBirthdays', true)
            ->where('canManageEvents', true)
            ->has('upcomingEvents', 2)
            ->has('calendarEvents', 3) // draft1 + pub1 + leader1 birthday
            ->where('calendarEvents.2.date', '2026-02-28')
        );

    // Toggle participant birthdays ON
    $this->actingAs($leader1)
        ->get(route('events.index', ['calendar_month' => '2026-02', 'show_participant_birthdays' => '1']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('calendarEvents', 4) // + participant1 birthday
        );

    // 2. Member FC: NO calendar, Published/Done only
    $this->actingAs($member1)
        ->get(route('events.index', ['calendar_month' => '2026-02']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Events/Index')
            ->where('viewerScope', 'member')
            ->where('showCalendar', false)
            ->where('canManageEvents', false)
            ->has('calendarEvents', 0)
            ->has('upcomingEvents', 1)
            ->where('upcomingEvents.0.id', $pub1->id)
        );

    // 3. Leader Wilayah 1: own Wilayah Published/Done only (no Draft, no Wilayah 2), birthdays only when filtering 1 Rayon
    $this->actingAs($leaderWil1)
        ->get(route('events.index', ['calendar_month' => '2026-02']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Events/Index')
            ->where('viewerScope', 'wilayah')
            ->where('showCalendar', true)
            ->where('canShowBirthdays', false)
            ->where('canManageEvents', false)
            ->has('upcomingEvents', 2) // pub1 + pub1b
            ->has('calendarEvents', 2)
        );

    // Leader Wilayah 1 filters to Rayon 1A -> birthdays appear
    $this->actingAs($leaderWil1)
        ->get(route('events.index', ['calendar_month' => '2026-02', 'family_care_id' => $fc1->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('canShowBirthdays', true)
            ->has('upcomingEvents', 1)
            ->has('calendarEvents', 2) // pub1 + leader1 birthday
        );

    // Leader Wilayah 1 read-only /events/{event} scoping
    $this->actingAs($leaderWil1)->get(route('events.show', $pub1))->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('canManageEvents', false)
            ->where('activeTab', 'detail')
        );
    $this->actingAs($leaderWil1)->get(route('events.show', $draft1))->assertForbidden();
    $this->actingAs($leaderWil1)->get(route('events.show', $pub2))->assertNotFound();

    // 4. Head Depart FC: sees all Wilayahs' Published/Done events, read-only detail access
    $this->actingAs($head)
        ->get(route('events.index', ['calendar_month' => '2026-02']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Events/Index')
            ->where('viewerScope', 'head')
            ->where('showCalendar', true)
            ->where('canShowBirthdays', false)
            ->has('upcomingEvents', 3) // pub1 + pub1b + pub2
            ->has('calendarEvents', 3)
        );

    // Head filters by Wilayah 2 -> only Rayon 2A
    $this->actingAs($head)
        ->get(route('events.index', ['calendar_month' => '2026-02', 'wilayah_id' => $wil2->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('upcomingEvents', 1)
            ->where('upcomingEvents.0.id', $pub2->id)
        );

    $this->actingAs($head)->get(route('events.show', $pub2))->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('canManageEvents', false)
            ->where('activeTab', 'detail')
        );
    $this->actingAs($head)->get(route('events.show', $draft1))->assertForbidden();
});

it('allows Leader Wilayah FC to switch Rayons in own Wilayah and Head Depart FC to switch any Rayon on /lead', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $fc1b = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1B', 'name' => 'Rayon 1B', 'slug' => 'rayon-1b']);
    $fc2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);

    $leaderWil1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => null]);
    $leaderWil1->assignRole(AppRole::LeaderWilayahFc->value);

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

it('parses CalendarFeedService months strictly without day overflow', function (): void {
    $service = app(CalendarFeedService::class);

    expect($service->parseMonth('2026-02')->format('Y-m-d'))->toBe('2026-02-01')
        ->and($service->parseMonth('2026-99')->format('Y-m-d'))->toBe(now()->startOfMonth()->format('Y-m-d'));
});
