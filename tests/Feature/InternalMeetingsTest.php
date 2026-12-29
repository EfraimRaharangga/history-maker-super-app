<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\AttendanceStatus;
use App\Enums\EventStatus;
use App\Enums\InternalMeetingScope;
use App\Enums\MeetingMode;
use App\Models\Event;
use App\Models\FamilyCare;
use App\Models\InternalMeeting;
use App\Models\InternalMeetingAttendance;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('lets Leader Wilayah FC create wilayah_rayons meetings as draft, scopes audience strictly to own Wilayah, and allows equal-leader co-management', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $r2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);

    $wil1LeaderA = User::factory()->create(['name' => 'Leader Wil 1A', 'wilayah_id' => $wil1->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $wil1LeaderA->assignRole(AppRole::LeaderWilayahFc->value);

    $wil1LeaderB = User::factory()->create(['name' => 'Leader Wil 1B', 'wilayah_id' => $wil1->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $wil1LeaderB->assignRole(AppRole::LeaderWilayahFc->value);

    $wil2Leader = User::factory()->create(['name' => 'Leader Wil 2', 'wilayah_id' => $wil2->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $wil2Leader->assignRole(AppRole::LeaderWilayahFc->value);

    $rayon1Leader = User::factory()->create(['name' => 'Rayon Leader 1A', 'wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $rayon1Leader->assignRole(AppRole::LeaderRayonFc->value);

    $rayon2Leader = User::factory()->create(['name' => 'Rayon Leader 2A', 'wilayah_id' => $wil2->id, 'family_care_id' => $r2->id, 'has_served_as_rayon_leader' => true]);
    $rayon2Leader->assignRole(AppRole::LeaderRayonFc->value);

    // Rejects past date on creation
    $this->actingAs($wil1LeaderA)
        ->post(route('internal-meetings.store'), [
            'title' => 'Rapat Lampau',
            'scheduled_at' => now()->subHour()->format('Y-m-d\TH:i'),
        ])
        ->assertSessionHasErrors('scheduled_at');

    // Creates meeting defaulting to draft & wilayah_rayons scoped to own Wilayah
    $this->actingAs($wil1LeaderA)
        ->post(route('internal-meetings.store'), [
            'title' => 'Rapat Koordinasi Wilayah 1',
            'scheduled_at' => now()->addDays(2)->format('Y-m-d\TH:i'),
            'location_or_link' => 'https://meet.example.com/wil1',
            'agenda_notes' => 'Evaluasi bulanan rayon.',
        ])
        ->assertRedirect();

    $meeting = InternalMeeting::query()->where('title', 'Rapat Koordinasi Wilayah 1')->firstOrFail();
    expect($meeting->status)->toBe(EventStatus::Draft);
    expect($meeting->scope)->toBe(InternalMeetingScope::WilayahRayons);
    expect($meeting->wilayah_id)->toBe($wil1->id);

    // Fellow Leader Wilayah 1 can co-manage and see invited audience strictly within Wilayah 1
    $this->actingAs($wil1LeaderB)
        ->get(route('internal-meetings.show', $meeting->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('InternalMeetings/Show')
            ->where('canManage', true)
            ->has('attendees', 3)
            ->where('attendees', function ($attendees) use ($wil1LeaderA, $wil1LeaderB, $rayon1Leader, $wil2Leader, $rayon2Leader): bool {
                $ids = collect($attendees)->pluck('user_id')->all();

                return in_array($wil1LeaderA->id, $ids, true)
                    && in_array($wil1LeaderB->id, $ids, true)
                    && in_array($rayon1Leader->id, $ids, true)
                    && ! in_array($wil2Leader->id, $ids, true)
                    && ! in_array($rayon2Leader->id, $ids, true);
            })
        );

    // Leader Wilayah 2 cannot view or mutate Wilayah 1 meeting
    $this->actingAs($wil2Leader)
        ->get(route('internal-meetings.show', $meeting->id))
        ->assertForbidden();

    $this->actingAs($wil2Leader)
        ->patch(route('internal-meetings.update', $meeting->id), [
            'title' => 'Bajakan',
            'scheduled_at' => now()->addDays(3)->format('Y-m-d\TH:i'),
        ])
        ->assertForbidden();

    // Pure Leader Wilayah 1 cannot create Head-scope meeting
    $this->actingAs($wil1LeaderA)
        ->post(route('internal-meetings.store'), [
            'title' => 'Rapat Paksa Head',
            'scope' => InternalMeetingScope::HeadAllLeaders->value,
            'scheduled_at' => now()->addDays(2)->format('Y-m-d\TH:i'),
        ])
        ->assertSessionHasErrors('scope');
});

it('lets Head Depart FC create head_wilayah and head_all_leaders meetings including active Head without duplicating multi-role users', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $head = User::factory()->create(['name' => 'Head FC', 'wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    // Multi-role user holding both Leader Wilayah FC and Leader Rayon FC
    $multiLeader = User::factory()->create(['name' => 'Multi Leader', 'wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $multiLeader->assignRole([AppRole::LeaderWilayahFc->value, AppRole::LeaderRayonFc->value]);

    $rayonLeader = User::factory()->create(['name' => 'Pure Rayon Leader', 'wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $rayonLeader->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create(['name' => 'Regular Member', 'wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $member->assignRole(AppRole::MemberFc->value);

    // Create head_wilayah
    $this->actingAs($head)
        ->post(route('internal-meetings.store'), [
            'title' => 'Rapat Head dan Wilayah',
            'scope' => InternalMeetingScope::HeadWilayah->value,
            'scheduled_at' => now()->addDay()->format('Y-m-d\TH:i'),
        ])
        ->assertRedirect();

    $headWilayahMeeting = InternalMeeting::query()->where('title', 'Rapat Head dan Wilayah')->firstOrFail();

    $this->actingAs($head)
        ->get(route('internal-meetings.show', $headWilayahMeeting->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('attendees', 2)
            ->where('attendees', function ($attendees) use ($head, $multiLeader, $rayonLeader, $member): bool {
                $ids = collect($attendees)->pluck('user_id')->all();

                return in_array($head->id, $ids, true)
                    && in_array($multiLeader->id, $ids, true)
                    && ! in_array($rayonLeader->id, $ids, true)
                    && ! in_array($member->id, $ids, true);
            })
        );

    // Create head_all_leaders
    $this->actingAs($head)
        ->post(route('internal-meetings.store'), [
            'title' => 'Rapat Gabungan Seluruh Leader',
            'scope' => InternalMeetingScope::HeadAllLeaders->value,
            'scheduled_at' => now()->addDays(2)->format('Y-m-d\TH:i'),
        ])
        ->assertRedirect();

    $allLeadersMeeting = InternalMeeting::query()->where('title', 'Rapat Gabungan Seluruh Leader')->firstOrFail();

    $this->actingAs($head)
        ->get(route('internal-meetings.show', $allLeadersMeeting->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('attendees', 3)
            ->where('attendees', function ($attendees) use ($head, $multiLeader, $rayonLeader): bool {
                $ids = collect($attendees)->pluck('user_id')->all();

                return count($ids) === count(array_unique($ids))
                    && in_array($head->id, $ids, true)
                    && in_array($multiLeader->id, $ids, true)
                    && in_array($rayonLeader->id, $ids, true);
            })
        );
});

it('enforces read-only access for Leader Rayon FC, blocks Member FC and FU Team completely, and hides internal meetings from Member FC /events', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $rayonLeader = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $rayonLeader->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $member->assignRole(AppRole::MemberFc->value);

    $fuTeam = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $fuTeam->assignRole(AppRole::FuTeam->value);

    $draftMeeting = InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::WilayahRayons,
        'wilayah_id' => $wil1->id,
        'title' => 'Draft Wilayah 1',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->addDay(),
    ]);
    $publishedWil1 = InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::WilayahRayons,
        'wilayah_id' => $wil1->id,
        'title' => 'Published Wilayah 1',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDay(),
    ]);
    $publishedWil2 = InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::WilayahRayons,
        'wilayah_id' => $wil2->id,
        'title' => 'Published Wilayah 2',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDay(),
    ]);
    $headWilayahOnly = InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::HeadWilayah,
        'wilayah_id' => null,
        'title' => 'Head & Wilayah Only',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDay(),
    ]);
    $headAllPublished = InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::HeadAllLeaders,
        'wilayah_id' => null,
        'title' => 'All Leaders Meeting',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDay(),
    ]);

    // Leader Rayon FC access matrix
    $this->actingAs($rayonLeader)->get(route('internal-meetings.show', $draftMeeting->id))->assertForbidden();
    $this->actingAs($rayonLeader)->get(route('internal-meetings.show', $publishedWil2->id))->assertForbidden();
    $this->actingAs($rayonLeader)->get(route('internal-meetings.show', $headWilayahOnly->id))->assertForbidden();

    $this->actingAs($rayonLeader)->get(route('internal-meetings.show', $publishedWil1->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('canManage', false)->where('attendees', []));

    $this->actingAs($rayonLeader)->get(route('internal-meetings.show', $headAllPublished->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('canManage', false));

    // Leader Rayon FC cannot create/mutate
    $this->actingAs($rayonLeader)->post(route('internal-meetings.store'), [
        'title' => 'Ilegal',
        'scheduled_at' => now()->addDay()->format('Y-m-d\TH:i'),
    ])->assertForbidden();
    $this->actingAs($rayonLeader)->patch(route('internal-meetings.update', $publishedWil1->id), [
        'title' => 'Edit Ilegal',
        'scheduled_at' => now()->addDays(2)->format('Y-m-d\TH:i'),
    ])->assertForbidden();
    $this->actingAs($rayonLeader)->post(route('internal-meetings.attendance.store', $publishedWil1->id), [
        'user_id' => $rayonLeader->id,
        'status' => AttendanceStatus::Present->value,
    ])->assertForbidden();

    // Member FC & FU Team strictly blocked from all internal meeting routes
    foreach ([$member, $fuTeam] as $blockedUser) {
        $this->actingAs($blockedUser)->get(route('internal-meetings.show', $publishedWil1->id))->assertForbidden();
        $this->actingAs($blockedUser)->post(route('internal-meetings.store'), [
            'title' => 'Blocked',
            'scheduled_at' => now()->addDay()->format('Y-m-d\TH:i'),
        ])->assertForbidden();
    }

    // Member FC sees zero internal meetings on /home
    $this->actingAs($member)
        ->get(route('home.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('canViewInternalMeetings', false)
            ->where('publishedInternalMeetings', [])
            ->where('calendarEvents', [])
        );

    // Leader Rayon FC sees internal meetings in /internal-meetings and /calendar
    $this->actingAs($rayonLeader)
        ->get(route('internal-meetings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('InternalMeetings/Index')
            ->where('canCreateInternalMeetings', false)
            ->has('meetings', 2)
        );

    $this->actingAs($rayonLeader)
        ->get(route('calendar.index', ['calendar_month' => now()->addDay()->format('Y-m')]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('calendarEvents', fn ($events) => collect($events)->where('kind', 'internal_meeting')->count() === 2)
        );
});

it('transitions draft -> published -> done, saves attendance only when published, locks all mutations when done, and never affects FC held meets analytics', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $wilLeader = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $wilLeader->assignRole(AppRole::LeaderWilayahFc->value);

    $member = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $member->assignRole(AppRole::MemberFc->value);

    $heldMeetsBefore = Event::query()->heldMeets()->count();

    $meeting = InternalMeeting::query()->create([
        'scope' => InternalMeetingScope::HeadWilayah,
        'wilayah_id' => null,
        'title' => 'Rapat Evaluasi Kuartal',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->addDay(),
        'created_by' => $head->id,
    ]);

    // Cannot record attendance while draft
    $this->actingAs($head)
        ->post(route('internal-meetings.attendance.store', $meeting->id), [
            'user_id' => $wilLeader->id,
            'status' => AttendanceStatus::Present->value,
        ])
        ->assertForbidden();

    // Publish
    $this->actingAs($head)
        ->patch(route('internal-meetings.status', $meeting->id), ['status' => EventStatus::Published->value])
        ->assertRedirect();
    expect($meeting->fresh()->status)->toBe(EventStatus::Published);

    // Rejects non-invited Member FC on attendance
    $this->actingAs($head)
        ->post(route('internal-meetings.attendance.store', $meeting->id), [
            'user_id' => $member->id,
            'status' => AttendanceStatus::Present->value,
        ])
        ->assertSessionHasErrors('user_id');

    // Saves attendance for invited Leader Wilayah FC
    $this->actingAs($head)
        ->post(route('internal-meetings.attendance.store', $meeting->id), [
            'user_id' => $wilLeader->id,
            'status' => AttendanceStatus::Present->value,
        ])
        ->assertRedirect();

    expect(InternalMeetingAttendance::query()->where('internal_meeting_id', $meeting->id)->count())->toBe(1);

    // Mark Done
    $this->actingAs($head)
        ->patch(route('internal-meetings.status', $meeting->id), ['status' => EventStatus::Done->value])
        ->assertRedirect();
    expect($meeting->fresh()->status)->toBe(EventStatus::Done);

    // All mutations strictly return 403 once Done
    $this->actingAs($head)->patch(route('internal-meetings.update', $meeting->id), [
        'title' => 'Ubah Setelah Done',
        'scheduled_at' => now()->addDays(2)->format('Y-m-d\TH:i'),
    ])->assertForbidden();
    $this->actingAs($head)->patch(route('internal-meetings.status', $meeting->id), [
        'status' => EventStatus::Published->value,
    ])->assertForbidden();
    $this->actingAs($head)->post(route('internal-meetings.attendance.store', $meeting->id), [
        'user_id' => $wilLeader->id,
        'status' => AttendanceStatus::Absent->value,
    ])->assertForbidden();
    $this->actingAs($head)->delete(route('internal-meetings.destroy', $meeting->id))->assertForbidden();

    // Existing FC held meets count is 100% untouched
    expect(Event::query()->heldMeets()->count())->toBe($heldMeetsBefore);
});

it('supports offline and online meeting_mode on create, edit, calendar, and detail pages', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    // Rejects invalid meeting_mode
    $this->actingAs($head)
        ->post(route('internal-meetings.store'), [
            'title' => 'Rapat Mode Salah',
            'scope' => InternalMeetingScope::HeadWilayah->value,
            'meeting_mode' => 'hybrid',
            'scheduled_at' => now()->addDay()->format('Y-m-d\TH:i'),
        ])
        ->assertSessionHasErrors('meeting_mode');

    // Create offline meeting with venue
    $this->actingAs($head)
        ->post(route('internal-meetings.store'), [
            'title' => 'Rapat Offline Basecamp',
            'scope' => InternalMeetingScope::HeadWilayah->value,
            'meeting_mode' => MeetingMode::Offline->value,
            'scheduled_at' => now()->addDay()->format('Y-m-d\TH:i'),
            'location_or_link' => 'Basecamp Lt. 2 Semarang',
        ])
        ->assertRedirect();

    $offline = InternalMeeting::query()->where('title', 'Rapat Offline Basecamp')->firstOrFail();
    expect($offline->meeting_mode)->toBe(MeetingMode::Offline);
    expect($offline->location_or_link)->toBe('Basecamp Lt. 2 Semarang');

    // Create online meeting without link (optional)
    $this->actingAs($head)
        ->post(route('internal-meetings.store'), [
            'title' => 'Rapat Online Singkat',
            'scope' => InternalMeetingScope::HeadAllLeaders->value,
            'meeting_mode' => MeetingMode::Online->value,
            'scheduled_at' => now()->addDays(2)->format('Y-m-d\TH:i'),
        ])
        ->assertRedirect();

    $online = InternalMeeting::query()->where('title', 'Rapat Online Singkat')->firstOrFail();
    expect($online->meeting_mode)->toBe(MeetingMode::Online);

    // Switch offline meeting to online via update
    $this->actingAs($head)
        ->patch(route('internal-meetings.update', $offline->id), [
            'title' => 'Rapat Offline Basecamp',
            'meeting_mode' => MeetingMode::Online->value,
            'scheduled_at' => now()->addDay()->format('Y-m-d\TH:i'),
            'location_or_link' => 'https://meet.google.com/abc-defg-hij',
        ])
        ->assertRedirect();

    $offline->refresh();
    expect($offline->meeting_mode)->toBe(MeetingMode::Online);

    // Detail Inertia prop exposes meeting_mode & meeting_mode_label
    $this->actingAs($head)
        ->get(route('internal-meetings.show', $offline->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('meeting.meeting_mode', 'online')
            ->where('meeting.meeting_mode_label', 'Online')
            ->where('meeting.location_or_link', 'https://meet.google.com/abc-defg-hij')
        );

    // /internal-meetings Inertia prop exposes meeting_mode (in draft tab since meetings start as draft)
    $this->actingAs($head)
        ->get(route('internal-meetings.index', ['tab' => 'draft']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('meetings', fn ($items) => collect($items)->firstWhere('id', $offline->id)['meeting_mode_label'] === 'Online')
        );

    // Head Home (/home) calendarEvents exposes meeting_mode
    $this->actingAs($head)
        ->get(route('home.index', [
            'calendar_month' => now()->addDay()->format('Y-m'),
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('calendarEvents', fn ($events) => collect($events)->firstWhere('id', 'im-'.$online->id)['meeting_mode'] === 'online')
        );
});
