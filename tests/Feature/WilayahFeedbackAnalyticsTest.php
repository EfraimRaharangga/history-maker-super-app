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

it('locks /wilayah/feedback strictly to own wilayah_id, denies lower roles, and exposes zero identity/rating fields', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $r2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);
    $t1 = EventType::query()->create(['family_care_id' => $r1->id, 'name' => 'Regular']);
    $t2 = EventType::query()->create(['family_care_id' => $r2->id, 'name' => 'Regular']);

    $ev1 = Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $t1->id,
        'title' => 'Meet Wilayah 1',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->subDay(),
    ]);
    $ev2 = Event::query()->create([
        'family_care_id' => $r2->id,
        'event_type_id' => $t2->id,
        'title' => 'Meet Wilayah 2',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->subDay(),
    ]);

    Feedback::query()->create([
        'family_care_id' => $r1->id,
        'event_id' => $ev1->id,
        'word_understanding' => WordUnderstanding::VeryUnderstood,
        'word_explanation' => 'Sangat membangun iman di wilayah 1.',
        'atmosphere_feeling' => AtmosphereFeeling::VeryWarm,
        'atmosphere_explanation' => 'Hangat dan ramah.',
        'needs_prayer_care' => false,
        'is_reviewed' => false,
    ]);
    Feedback::query()->create([
        'family_care_id' => $r2->id,
        'event_id' => $ev2->id,
        'word_understanding' => WordUnderstanding::NotUnderstood,
        'word_explanation' => 'Rahasia wilayah 2.',
        'atmosphere_feeling' => AtmosphereFeeling::Awkward,
        'atmosphere_explanation' => 'Agak canggung.',
        'needs_prayer_care' => false,
        'is_reviewed' => false,
    ]);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $leaderWil1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $leaderWil1->assignRole(AppRole::LeaderWilayahFc->value);

    $leaderRayon = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $leaderRayon->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $member->assignRole(AppRole::MemberFc->value);

    $fuTeam = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $fuTeam->assignRole(AppRole::FuTeam->value);

    // Lower roles strictly receive 403
    $this->actingAs($leaderRayon)->get(route('wilayah.feedback'))->assertForbidden();
    $this->actingAs($member)->get(route('wilayah.feedback'))->assertForbidden();
    $this->actingAs($fuTeam)->get(route('wilayah.feedback'))->assertForbidden();

    // Leader Wilayah 1 cannot spoof wilayah_id or family_care_id to read Wilayah 2 feedback
    $this->actingAs($leaderWil1)
        ->get(route('wilayah.feedback', [
            'wilayah_id' => $wil2->id,
            'family_care_id' => $r2->id,
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Wilayah/FeedbackAnalytics')
            ->where('canSwitchWilayah', false)
            ->where('selectedWilayah.id', $wil1->id)
            ->has('wilayahOptions', 0)
            ->where('kpis.total_feedbacks', 1)
            ->has('feedbacks', 1)
            ->where('feedbacks.0.family_care_code', 'FC-1A')
            ->where('feedbacks.0.word_explanation', 'Sangat membangun iman di wilayah 1.')
            ->missing('feedbacks.0.user_id')
            ->missing('feedbacks.0.ip_address')
            ->missing('feedbacks.0.user_agent')
            ->missing('feedbacks.0.rating')
            ->where('pagination.per_page', 25)
        );

    // Head Depart FC can switch to Wilayah 2 cleanly
    $this->actingAs($head)
        ->get(route('wilayah.feedback', ['wilayah_id' => $wil2->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Wilayah/FeedbackAnalytics')
            ->where('canSwitchWilayah', true)
            ->where('selectedWilayah.id', $wil2->id)
            ->has('wilayahOptions', 2)
            ->where('kpis.total_feedbacks', 1)
            ->where('feedbacks.0.family_care_code', 'FC-2A')
        );
});
