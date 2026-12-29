<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\EventRsvpResponse;
use App\Enums\EventStatus;
use App\Enums\InternalMeetingScope;
use App\Enums\MeetingMode;
use App\Models\Event;
use App\Models\EventRsvp;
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

it('serves role-scoped shelves, draft strip, and Head-only inline calendar on Home (/home)', function (): void {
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

    // 1. Member FC
    $this->actingAs($member1)
        ->get(route('home.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Home/Index')
            ->where('viewerScope', 'member')
            ->where('showHomeCalendar', false)
            ->where('canViewInternalMeetings', false)
            ->has('draftItems', 0)
            ->has('publishedEvents', 1)
            ->has('publishedInternalMeetings', 0)
            ->has('doneEvents', 1)
        );

    // 2. Leader Rayon FC
    $this->actingAs($rayon1Leader)
        ->get(route('home.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Home/Index')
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

    // 3. Pure Leader Wilayah FC
    $this->actingAs($wil1Leader)
        ->get(route('home.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Home/Index')
            ->where('viewerScope', 'wilayah')
            ->where('showHomeCalendar', false)
            ->has('draftItems', 1)
            ->where('draftItems.0.id', $imDraftWil1->id)
            ->has('publishedEvents', 1)
            ->has('publishedInternalMeetings', 1)
        );

    // 4. Head Depart FC
    $this->actingAs($head)
        ->get(route('home.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Home/Index')
            ->where('viewerScope', 'head')
            ->where('showHomeCalendar', true)
            ->has('draftItems', 1)
            ->where('draftItems.0.id', $imDraftHead->id)
            ->has('publishedEvents', 2)
            ->has('publishedInternalMeetings', 1)
            ->has('doneEvents', 1)
        );
});

it('separates /events and /internal-meetings with tabs, filters, pagination, RSVP tags, and protected /create pages', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $t = EventType::query()->create(['family_care_id' => $fc->id, 'name' => 'Regular FC']);

    $pubEvent = Event::query()->create([
        'family_care_id' => $fc->id,
        'event_type_id' => $t->id,
        'title' => 'Ibadah Spesial Paskah',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDays(3),
    ]);
    Event::query()->create([
        'family_care_id' => $fc->id,
        'event_type_id' => $t->id,
        'title' => 'Draft Rahasia Rayon',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->addDays(4),
    ]);

    InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::HeadAllLeaders,
        'wilayah_id' => null,
        'title' => 'Rapat Online Nasional',
        'status' => EventStatus::Published,
        'meeting_mode' => MeetingMode::Online,
        'scheduled_at' => now()->addDays(2),
    ]);
    InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::WilayahRayons,
        'wilayah_id' => $wil->id,
        'title' => 'Rapat Offline Wilayah',
        'status' => EventStatus::Published,
        'meeting_mode' => MeetingMode::Offline,
        'scheduled_at' => now()->addDays(3),
    ]);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $wilLeader = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $wilLeader->assignRole(AppRole::LeaderWilayahFc->value);

    $rayonLeader = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $rayonLeader->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $member->assignRole(AppRole::MemberFc->value);

    $fuTeam = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $fuTeam->assignRole(AppRole::FuTeam->value);

    EventRsvp::query()->create([
        'event_id' => $pubEvent->id,
        'user_id' => $member->id,
        'response' => EventRsvpResponse::Going,
        'responded_at' => now(),
    ]);

    // /events/all redirects to /events
    $this->actingAs($member)->get(route('events.all'))->assertRedirect(route('events.index'));

    // /events shows my_rsvp_response & forces tab=draft back to published for Member FC
    $this->actingAs($member)
        ->get(route('events.index', ['tab' => 'draft', 'search' => 'Paskah']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Events/Index')
            ->where('activeTab', 'published')
            ->where('tabCounts.draft', 0)
            ->where('pagination.per_page', 25)
            ->has('events', 1)
            ->where('events.0.title', 'Ibadah Spesial Paskah')
            ->where('events.0.my_rsvp_response', 'going')
        );

    // Leader Rayon FC CAN see tab=draft
    $this->actingAs($rayonLeader)
        ->get(route('events.index', ['tab' => 'draft']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('activeTab', 'draft')
            ->where('tabCounts.draft', 1)
            ->has('events', 1)
            ->where('events.0.title', 'Draft Rahasia Rayon')
        );

    // /events/create RBAC
    $this->actingAs($rayonLeader)
        ->get(route('events.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Events/Create'));
    foreach ([$head, $wilLeader, $member, $fuTeam] as $denied) {
        $this->actingAs($denied)->get(route('events.create'))->assertForbidden();
    }

    // /internal-meetings/create RBAC
    $this->actingAs($head)
        ->get(route('internal-meetings.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('InternalMeetings/Create'));
    $this->actingAs($wilLeader)
        ->get(route('internal-meetings.create'))
        ->assertOk();
    foreach ([$rayonLeader, $member, $fuTeam] as $denied) {
        $this->actingAs($denied)->get(route('internal-meetings.create'))->assertForbidden();
    }

    // /internal-meetings filter by meeting_mode & scope
    $this->actingAs($rayonLeader)
        ->get(route('internal-meetings.index', ['meeting_mode' => 'online']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('InternalMeetings/Index')
            ->where('pagination.per_page', 25)
            ->has('meetings', 1)
            ->where('meetings.0.title', 'Rapat Online Nasional')
        );

    // Blocked on /calendar & /internal-meetings
    foreach ([$member, $fuTeam] as $blocked) {
        $this->actingAs($blocked)->get(route('calendar.index'))->assertForbidden();
        $this->actingAs($blocked)->get(route('internal-meetings.index'))->assertForbidden();
    }
});
