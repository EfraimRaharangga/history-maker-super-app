<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\EventStatus;
use App\Enums\InternalMeetingScope;
use App\Models\Event;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\InternalMeeting;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('serves role-scoped shelves, draft strip, and Head-only inline calendar on Home (/events)', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $fc1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $fc2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);
    $t1 = EventType::query()->create(['family_care_id' => $fc1->id, 'name' => 'Regular FC']);
    $t2 = EventType::query()->create(['family_care_id' => $fc2->id, 'name' => 'Regular FC']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $wil1Leader = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $wil1Leader->assignRole(AppRole::LeaderWilayahFc->value);

    $rayon1Leader = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $fc1->id, 'has_served_as_rayon_leader' => true]);
    $rayon1Leader->assignRole(AppRole::LeaderRayonFc->value);

    $member1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $fc1->id]);
    $member1->assignRole(AppRole::MemberFc->value);

    // Events
    $evDraftR1 = Event::query()->create([
        'family_care_id' => $fc1->id,
        'event_type_id' => $t1->id,
        'title' => 'Draft Rayon 1A',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->addDays(2),
    ]);
    Event::query()->create([
        'family_care_id' => $fc1->id,
        'event_type_id' => $t1->id,
        'title' => 'Published Rayon 1A',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDays(3),
    ]);
    Event::query()->create([
        'family_care_id' => $fc2->id,
        'event_type_id' => $t2->id,
        'title' => 'Published Rayon 2A',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDays(4),
    ]);
    Event::query()->create([
        'family_care_id' => $fc1->id,
        'event_type_id' => $t1->id,
        'title' => 'Done Rayon 1A',
        'status' => EventStatus::Done,
        'scheduled_at' => now()->subDays(2),
    ]);

    // Internal Meetings
    $imDraftWil1 = InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::WilayahRayons,
        'wilayah_id' => $wil1->id,
        'title' => 'Draft Rapat Wil 1',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->addDays(2),
    ]);
    $imDraftHead = InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::HeadAllLeaders,
        'wilayah_id' => null,
        'title' => 'Draft Rapat Head',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->addDays(2),
    ]);
    InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::HeadAllLeaders,
        'wilayah_id' => null,
        'title' => 'Published Gabungan Leader',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDays(5),
    ]);
    InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::HeadAllLeaders,
        'wilayah_id' => null,
        'title' => 'Done Gabungan Leader',
        'status' => EventStatus::Done,
        'scheduled_at' => now()->subDays(3),
    ]);

    // 1. Member FC: NO drafts, NO internal meetings, NO calendar, only own Rayon published/done
    $this->actingAs($member1)
        ->get(route('events.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Events/Index')
            ->where('viewerScope', 'member')
            ->where('showHomeCalendar', false)
            ->where('canViewInternalMeetings', false)
            ->has('draftItems', 0)
            ->has('publishedEvents', 1)
            ->has('publishedInternalMeetings', 0)
            ->has('doneEvents', 1)
        );

    // 2. Leader Rayon FC: own Rayon Draft only, own Rayon Published/Done, upcoming Published Meet Internal (not Done), NO inline calendar
    $this->actingAs($rayon1Leader)
        ->get(route('events.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('viewerScope', 'rayon')
            ->where('showHomeCalendar', false)
            ->where('canViewInternalMeetings', true)
            ->has('draftItems', 1)
            ->where('draftItems.0.id', $evDraftR1->id)
            ->has('publishedEvents', 1)
            ->has('publishedInternalMeetings', 1)
            ->where('publishedInternalMeetings.0.title', 'Published Gabungan Leader')
            ->has('doneEvents', 1)
        );

    // 3. Pure Leader Wilayah FC: Draft strip shows ONLY own InternalMeeting draft (NOT Rayon event draft), NO inline calendar
    $this->actingAs($wil1Leader)
        ->get(route('events.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('viewerScope', 'wilayah')
            ->where('showHomeCalendar', false)
            ->has('draftItems', 1)
            ->where('draftItems.0.id', $imDraftWil1->id)
            ->has('publishedEvents', 1)
            ->has('publishedInternalMeetings', 1)
        );

    // 4. Head Depart FC: inline calendar TRUE, sees ALL Published/Done events across Wilayahs, ONLY Head draft in draft strip
    $this->actingAs($head)
        ->get(route('events.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('viewerScope', 'head')
            ->where('showHomeCalendar', true)
            ->has('draftItems', 1)
            ->where('draftItems.0.id', $imDraftHead->id)
            ->has('publishedEvents', 2)
            ->has('publishedInternalMeetings', 1)
            ->has('doneEvents', 1)
        );
});

it('protects /calendar and /internal-meetings from Member FC and FU Team and keeps /events/all filterable', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $t = EventType::query()->create(['family_care_id' => $fc->id, 'name' => 'Regular FC']);

    Event::query()->create([
        'family_care_id' => $fc->id,
        'event_type_id' => $t->id,
        'title' => 'Ibadah Spesial Paskah',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDays(3),
    ]);

    $member = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $member->assignRole(AppRole::MemberFc->value);

    $fuTeam = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $fuTeam->assignRole(AppRole::FuTeam->value);

    $leader = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    // Blocked on /calendar & /internal-meetings
    foreach ([$member, $fuTeam] as $blocked) {
        $this->actingAs($blocked)->get(route('calendar.index'))->assertForbidden();
        $this->actingAs($blocked)->get(route('internal-meetings.index'))->assertForbidden();
    }

    // Leader accesses /calendar & /internal-meetings
    $this->actingAs($leader)
        ->get(route('calendar.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Calendar/Index'));

    $this->actingAs($leader)
        ->get(route('internal-meetings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('InternalMeetings/Index'));

    // /events/all supports search and tab=done
    $this->actingAs($member)
        ->get(route('events.all', ['search' => 'Paskah']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Events/All')
            ->has('upcomingEvents', 1)
            ->where('upcomingEvents.0.title', 'Ibadah Spesial Paskah')
        );
});
