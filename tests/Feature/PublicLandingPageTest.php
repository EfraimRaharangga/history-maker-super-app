<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\AttendanceStatus;
use App\Enums\EventRsvpResponse;
use App\Enums\EventStatus;
use App\Enums\InternalMeetingScope;
use App\Enums\MeetingMode;
use App\Models\Event;
use App\Models\EventAttendance;
use App\Models\EventPhoto;
use App\Models\EventRsvp;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\HomeBanner;
use App\Models\InternalMeeting;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
    Storage::fake('public');
});

it('renders the public Landing Page with 200 for guests instead of redirecting to login', function (): void {
    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Landing/Index')
            ->where('banners', [])
            ->where('publicEvents', [])
            ->where('androidApkUrl', null)
        );
});

it('still redirects authenticated users to their role default home route when visiting /', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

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

    foreach ([$head, $wilLeader, $rayonLeader, $member] as $user) {
        $this->actingAs($user)
            ->get('/')
            ->assertRedirect(route('home.index'));
    }

    $this->actingAs($fuTeam)
        ->get('/')
        ->assertRedirect(route('profile.show'));
});

it('exposes only safe public fields for up to 8 published/done events and never leaks draft, internal meetings, or private data', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah Timur', 'slug' => 'wilayah-timur']);
    $fc = FamilyCare::query()->create([
        'wilayah_id' => $wil->id,
        'code' => 'FC-1A',
        'name' => 'Rayon Tembalang',
        'slug' => 'rayon-tembalang',
        'color_token' => 'indigo',
    ]);

    $eventType = EventType::query()->create([
        'family_care_id' => $fc->id,
        'name' => 'Pertemuan Sel',
        'slug' => 'pertemuan-sel',
    ]);

    $leader = User::factory()->create([
        'name' => 'Rahasia Leader Privat',
        'phone' => '6281234567890',
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
    ]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create([
        'name' => 'Rahasia Member Privat',
        'phone' => '6289876543210',
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
    ]);
    $member->assignRole(AppRole::MemberFc->value);

    // Draft event (MUST NOT appear)
    Event::query()->create([
        'family_care_id' => $fc->id,
        'event_type_id' => $eventType->id,
        'title' => 'Acara Draft Rahasia',
        'status' => EventStatus::Draft->value,
        'scheduled_at' => now()->addDays(1),
        'location' => 'Alamat Pribadi Draft',
        'description' => 'Catatan Internal Draft',
        'created_by' => $leader->id,
    ]);

    // Published InternalMeeting (MUST NOT appear)
    InternalMeeting::query()->create([
        'title' => 'Rapat Internal Leader Rahasia',
        'scope' => InternalMeetingScope::HeadAllLeaders->value,
        'status' => EventStatus::Published->value,
        'meeting_mode' => MeetingMode::Offline->value,
        'scheduled_at' => now()->addDays(2),
        'location_or_link' => 'Ruang Rahasia Leader',
        'agenda_notes' => 'Agenda sensitif internal',
        'created_by' => $leader->id,
    ]);

    // Upcoming Published FC Event with sensitive fields attached
    $upcoming = Event::query()->create([
        'family_care_id' => $fc->id,
        'event_type_id' => $eventType->id,
        'title' => 'Fellowship Terbuka Tembalang',
        'status' => EventStatus::Published->value,
        'scheduled_at' => now()->addDays(3),
        'location' => 'Jl. Rumah Pribadi No. 99 Semarang',
        'description' => 'Catatan internal pengembalaan rahasia',
        'devotion_title' => 'Renungan Internal',
        'devotion_content' => 'Isi renungan internal rahasia',
        'poster_path' => 'events/posters/sample.jpg',
        'feedback_pin' => '4829',
        'pin_expires_at' => now()->addHours(24),
        'created_by' => $leader->id,
    ]);

    EventPhoto::query()->create([
        'family_care_id' => $fc->id,
        'event_id' => $upcoming->id,
        'photo_path' => 'events/highlights/private-face.jpg',
        'sort_order' => 0,
    ]);

    EventAttendance::query()->create([
        'family_care_id' => $fc->id,
        'event_id' => $upcoming->id,
        'user_id' => $member->id,
        'status' => AttendanceStatus::Present->value,
        'checked_in_by' => $leader->id,
        'checked_in_at' => now(),
    ]);

    EventRsvp::query()->create([
        'event_id' => $upcoming->id,
        'user_id' => $member->id,
        'response' => EventRsvpResponse::Declined->value,
        'decline_reason' => 'Alasan pribadi rahasia',
        'responded_at' => now(),
    ]);

    // Create 9 Done events so total published+done > 8 and verify cap = 8 with upcoming first
    for ($i = 1; $i <= 9; $i++) {
        Event::query()->create([
            'family_care_id' => $fc->id,
            'event_type_id' => $eventType->id,
            'title' => "Acara Selesai {$i}",
            'status' => EventStatus::Done->value,
            'scheduled_at' => now()->subDays($i),
            'created_by' => $leader->id,
        ]);
    }

    $allowedKeys = [
        'id',
        'title',
        'status',
        'status_label',
        'event_type_name',
        'scheduled_at',
        'event_date_formatted',
        'poster_url',
        'family_care_name',
        'family_care_code',
        'wilayah_name',
        'color_token',
    ];

    $response = $this->get('/');

    $response->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Landing/Index')
            ->has('publicEvents', 8)
            ->where('publicEvents.0.id', $upcoming->id)
            ->where('publicEvents.0.title', 'Fellowship Terbuka Tembalang')
            ->where('publicEvents.0.family_care_name', 'Rayon Tembalang')
            ->where('publicEvents.0.wilayah_name', 'Wilayah Timur')
            ->where('publicEvents', function ($events) use ($allowedKeys): bool {
                $titles = [];
                foreach ($events as $item) {
                    $keys = array_keys($item);
                    sort($keys);
                    $expected = $allowedKeys;
                    sort($expected);
                    if ($keys !== $expected) {
                        return false;
                    }
                    $titles[] = $item['title'];
                }

                return ! in_array('Acara Draft Rahasia', $titles, true)
                    && ! in_array('Rapat Internal Leader Rahasia', $titles, true);
            })
        );

    $body = $response->getContent();
    expect($body)->not->toContain('4829')
        ->not->toContain('Jl. Rumah Pribadi No. 99 Semarang')
        ->not->toContain('Catatan internal pengembalaan rahasia')
        ->not->toContain('Isi renungan internal rahasia')
        ->not->toContain('private-face.jpg')
        ->not->toContain('Alasan pribadi rahasia')
        ->not->toContain('Rahasia Leader Privat')
        ->not->toContain('Rahasia Member Privat')
        ->not->toContain('Acara Draft Rahasia')
        ->not->toContain('Rapat Internal Leader Rahasia');
});

it('syncs active scheduled banners, sanitizes auth-only banner links, and passes optional android_apk_url', function (): void {
    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    // Active banner with external link (kept)
    HomeBanner::query()->create([
        'title' => 'Banner Eksternal',
        'image_path' => 'banners/ext.jpg',
        'link_url' => 'https://example.com/thrive',
        'sort_order' => 1,
        'is_active' => true,
        'created_by' => $head->id,
    ]);

    // Active banner with public /feedback link (kept)
    HomeBanner::query()->create([
        'title' => 'Banner Feedback Publik',
        'image_path' => 'banners/fb.jpg',
        'link_url' => '/feedback',
        'sort_order' => 2,
        'is_active' => true,
        'created_by' => $head->id,
    ]);

    // Active banner with internal auth-only link (sanitized to null)
    HomeBanner::query()->create([
        'title' => 'Banner Link Internal',
        'image_path' => 'banners/int.jpg',
        'link_url' => '/events',
        'sort_order' => 3,
        'is_active' => true,
        'created_by' => $head->id,
    ]);

    // Inactive banner (excluded)
    HomeBanner::query()->create([
        'title' => 'Banner Nonaktif',
        'image_path' => 'banners/off.jpg',
        'sort_order' => 4,
        'is_active' => false,
        'created_by' => $head->id,
    ]);

    // Future scheduled banner (excluded)
    HomeBanner::query()->create([
        'title' => 'Banner Masa Depan',
        'image_path' => 'banners/future.jpg',
        'sort_order' => 5,
        'is_active' => true,
        'starts_at' => now()->addDays(5),
        'created_by' => $head->id,
    ]);

    config()->set('app.android_apk_url', 'https://example.com/downloads/history-maker.apk');

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Landing/Index')
            ->has('banners', 3)
            ->where('banners.0.title', 'Banner Eksternal')
            ->where('banners.0.link_url', 'https://example.com/thrive')
            ->where('banners.1.title', 'Banner Feedback Publik')
            ->where('banners.1.link_url', '/feedback')
            ->where('banners.2.title', 'Banner Link Internal')
            ->where('banners.2.link_url', null)
            ->where('androidApkUrl', 'https://example.com/downloads/history-maker.apk')
        );
});
