<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\AtmosphereFeeling;
use App\Enums\EventStatus;
use App\Enums\WordUnderstanding;
use App\Models\Event;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\Feedback;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('restricts /head/feedback strictly to Head Depart FC', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $leaderWil = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $leaderWil->assignRole(AppRole::LeaderWilayahFc->value);

    $leaderRayon = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $leaderRayon->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $member->assignRole(AppRole::MemberFc->value);

    $fu = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $fu->assignRole(AppRole::FuTeam->value);

    $this->actingAs($head)->get(route('head.feedback.index'))->assertOk();
    $this->actingAs($leaderWil)->get(route('head.feedback.index'))->assertForbidden();
    $this->actingAs($leaderRayon)->get(route('head.feedback.index'))->assertForbidden();
    $this->actingAs($member)->get(route('head.feedback.index'))->assertForbidden();
    $this->actingAs($fu)->get(route('head.feedback.index'))->assertForbidden();
});

it('aggregates cross-Wilayah and cross-Rayon anonymous feedback with full Prayer & Care details and filters', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $fc1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $fc2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);

    $t1 = EventType::query()->create(['family_care_id' => $fc1->id, 'name' => 'Regular FC']);
    $t2 = EventType::query()->create(['family_care_id' => $fc2->id, 'name' => 'Regular FC']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $evJan = Event::query()->create([
        'family_care_id' => $fc1->id,
        'event_type_id' => $t1->id,
        'title' => 'Meet Januari Rayon 1A',
        'status' => EventStatus::Done,
        'scheduled_at' => '2026-01-15 19:00:00',
    ]);

    $evFeb = Event::query()->create([
        'family_care_id' => $fc2->id,
        'event_type_id' => $t2->id,
        'title' => 'Meet Februari Rayon 2A',
        'status' => EventStatus::Published,
        'scheduled_at' => '2026-02-20 19:00:00',
    ]);

    Feedback::query()->create([
        'family_care_id' => $fc1->id,
        'event_id' => $evJan->id,
        'word_understanding' => WordUnderstanding::VeryUnderstood,
        'word_explanation' => 'Sangat memberkati tentang kasih.',
        'atmosphere_feeling' => AtmosphereFeeling::VeryWarm,
        'atmosphere_explanation' => 'Menyambut dengan hangat.',
        'suggestion_critique' => 'Sound system sedikit kecil.',
        'needs_prayer_care' => false,
        'is_reviewed' => true,
    ]);

    Feedback::query()->create([
        'family_care_id' => $fc2->id,
        'event_id' => $evFeb->id,
        'word_understanding' => WordUnderstanding::NotUnderstood,
        'word_explanation' => 'Pembahasan agak terlalu cepat.',
        'atmosphere_feeling' => AtmosphereFeeling::Awkward,
        'atmosphere_explanation' => 'Masih merasa canggung.',
        'suggestion_critique' => null,
        'needs_prayer_care' => true,
        'prayer_request' => 'Doakan wawancara kerja minggu depan.',
        'contact_name' => 'Rani',
        'contact_info' => '08123456789',
        'is_reviewed' => false,
    ]);

    // 1. All feedback overview
    $this->actingAs($head)
        ->get(route('head.feedback.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Head/FeedbackAnalytics')
            ->where('kpis.total_feedbacks', 2)
            ->where('kpis.unreviewed_count', 1)
            ->where('kpis.critique_count', 1)
            ->where('kpis.prayer_care_count', 1)
            ->where('kpis.positive_word_pct', 50)
            ->where('kpis.positive_atmosphere_pct', 50)
            ->where('kpis.rayons_with_feedback', 2)
            ->has('wilayahComparison', 2)
            ->has('rayonBreakdown', 2)
            ->where('rayonBreakdown.0.family_care_id', $fc2->id) // needs_attention sorted first
            ->where('rayonBreakdown.0.needs_attention_count', 1)
            ->has('feedbacks', 2)
        );

    // 2. Prayer & Care dimension exposes full pastoral request + optional contact
    $this->actingAs($head)
        ->get(route('head.feedback.index', ['dimension' => 'prayer']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('feedbacks', 1)
            ->where('feedbacks.0.prayer_request', 'Doakan wawancara kerja minggu depan.')
            ->where('feedbacks.0.contact_name', 'Rani')
            ->where('feedbacks.0.contact_info', '08123456789')
        );

    // 3. Month + Wilayah + Search filters
    $this->actingAs($head)
        ->get(route('head.feedback.index', ['month' => '2026-01', 'wilayah_id' => $wil1->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('kpis.total_feedbacks', 1)
            ->where('kpis.positive_word_pct', 100)
            ->where('feedbacks.0.family_care_code', 'FC-1A')
        );

    $this->actingAs($head)
        ->get(route('head.feedback.index', ['review_status' => 'unreviewed', 'search' => 'wawancara']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('feedbacks', 1)
            ->where('feedbacks.0.family_care_code', 'FC-2A')
            ->has('pagination')
            ->where('pagination.per_page', 25)
            ->where('pagination.total', 1)
        );
});
