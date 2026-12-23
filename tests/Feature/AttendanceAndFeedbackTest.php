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
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('guarantees 100% technical anonymity, removes star rating, and validates 4-dimension feedback submissions', function (): void {
    expect(Schema::hasColumn('feedbacks', 'user_id'))->toBeFalse()
        ->and(Schema::hasColumn('feedbacks', 'ip_address'))->toBeFalse()
        ->and(Schema::hasColumn('feedbacks', 'user_agent'))->toBeFalse()
        ->and(Schema::hasColumn('feedbacks', 'rating'))->toBeFalse()
        ->and(Schema::hasColumn('feedbacks', 'word_understanding'))->toBeTrue()
        ->and(Schema::hasColumn('feedbacks', 'atmosphere_feeling'))->toBeTrue()
        ->and(Schema::hasColumn('feedbacks', 'suggestion_critique'))->toBeTrue()
        ->and(Schema::hasColumn('feedbacks', 'prayer_request'))->toBeTrue();

    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $type = EventType::query()->create(['family_care_id' => $fc->id, 'name' => 'Regular FC']);

    $event = Event::query()->create([
        'family_care_id' => $fc->id,
        'event_type_id' => $type->id,
        'title' => 'Rayon 1A Malam Ini',
        'status' => EventStatus::Published,
        'scheduled_at' => now(),
        'feedback_pin' => '4821',
        'pin_expires_at' => now()->addHours(12),
    ]);

    $this->post(route('feedback.verify-pin'), ['pin' => '4821'])
        ->assertRedirect(route('feedback.index', ['pin' => '4821']));

    // Prayer request is required when needs_prayer_care is true
    $this->post(route('feedback.store'), [
        'pin' => '4821',
        'word_understanding' => WordUnderstanding::Understood->value,
        'word_explanation' => 'Penjelasan contoh kehidupan sangat membantu.',
        'atmosphere_feeling' => AtmosphereFeeling::Friendly->value,
        'atmosphere_explanation' => 'Semua teman menyambut dengan hangat.',
        'needs_prayer_care' => true,
        'prayer_request' => '',
    ])->assertSessionHasErrors('prayer_request');

    // Valid full submission
    $this->post(route('feedback.store'), [
        'pin' => '4821',
        'word_understanding' => WordUnderstanding::VeryUnderstood->value,
        'word_explanation' => 'Diberkati lewat ayat tentang kasih karunia.',
        'atmosphere_feeling' => AtmosphereFeeling::VeryWarm->value,
        'atmosphere_explanation' => 'Suasana sangat cair dan saling mendukung.',
        'suggestion_critique' => 'Acara bisa dimulai tepat waktu 19.00 WIB.',
        'needs_prayer_care' => true,
        'prayer_request' => 'Doakan persiapan ujian akhir semester minggu depan.',
        'contact_name' => 'Budi',
        'contact_info' => '0812345',
    ])->assertRedirect(route('feedback.index'));

    $saved = Feedback::query()->where('event_id', $event->id)->firstOrFail();
    expect($saved->word_understanding)->toBe(WordUnderstanding::VeryUnderstood)
        ->and($saved->atmosphere_feeling)->toBe(AtmosphereFeeling::VeryWarm)
        ->and($saved->prayer_request)->toContain('ujian akhir semester');
});

it('exposes ready events on /attendance and dimension filtering on /feedback-data scoped to Leader Rayon FC', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $fc1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $fc2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);
    $type1 = EventType::query()->create(['family_care_id' => $fc1->id, 'name' => 'Regular']);
    $type2 = EventType::query()->create(['family_care_id' => $fc2->id, 'name' => 'Regular']);

    $leader1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $fc1->id]);
    $leader1->assignRole(AppRole::LeaderRayonFc->value);

    $pub1 = Event::query()->create([
        'family_care_id' => $fc1->id,
        'event_type_id' => $type1->id,
        'title' => 'Siap Absen Rayon 1A',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addHour(),
        'feedback_pin' => '5511',
        'pin_expires_at' => now()->addHours(24),
    ]);

    Event::query()->create([
        'family_care_id' => $fc2->id,
        'event_type_id' => $type2->id,
        'title' => 'Siap Absen Rayon 2A (Harus Tersembunyi)',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addHour(),
        'feedback_pin' => '6622',
        'pin_expires_at' => now()->addHours(24),
    ]);

    Feedback::query()->create([
        'family_care_id' => $fc1->id,
        'event_id' => $pub1->id,
        'word_understanding' => WordUnderstanding::Understood,
        'word_explanation' => 'Sangat jelas.',
        'atmosphere_feeling' => AtmosphereFeeling::Friendly,
        'atmosphere_explanation' => 'Ramah sekali.',
        'suggestion_critique' => 'Tambahkan sesi tanya jawab.',
        'needs_prayer_care' => false,
    ]);

    Feedback::query()->create([
        'family_care_id' => $fc1->id,
        'event_id' => $pub1->id,
        'word_understanding' => WordUnderstanding::NotUnderstood,
        'word_explanation' => 'Bagian tengah agak cepat.',
        'atmosphere_feeling' => AtmosphereFeeling::Awkward,
        'atmosphere_explanation' => 'Baru pertama datang.',
        'suggestion_critique' => null,
        'needs_prayer_care' => true,
        'prayer_request' => 'Doakan kesehatan orang tua.',
    ]);

    $this->actingAs($leader1)
        ->get(route('attendance.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Attendance/Index')
            ->has('readyEvents', 1)
            ->where('readyEvents.0.id', $pub1->id)
            ->where('readyEvents.0.attendance_url', route('events.show', ['event' => $pub1->id, 'tab' => 'attendance']))
        );

    $this->actingAs($leader1)
        ->get(route('feedback.data', ['dimension' => 'prayer']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('FeedbackData/Index')
            ->has('readyEvents', 1)
            ->where('readyEvents.0.id', $pub1->id)
            ->where('kpis.total_feedbacks', 2)
            ->where('kpis.critique_count', 1)
            ->where('kpis.prayer_care_count', 1)
            ->has('feedbacks', 1)
            ->where('feedbacks.0.prayer_request', 'Doakan kesehatan orang tua.')
        );

    $this->actingAs($leader1)
        ->get(route('feedback.data', ['dimension' => 'critique']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('feedbacks', 1)
            ->where('feedbacks.0.suggestion_critique', 'Tambahkan sesi tanya jawab.')
        );
});
