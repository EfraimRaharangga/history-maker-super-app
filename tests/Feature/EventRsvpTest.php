<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\EventRsvpResponse;
use App\Enums\EventStatus;
use App\Models\Event;
use App\Models\EventAttendance;
use App\Models\EventRsvp;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('requires decline_reason on declined RSVP, clears it when switching to going, and never touches event_attendances', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $t1 = EventType::query()->create(['family_care_id' => $r1->id, 'name' => 'Regular']);

    $event = Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $t1->id,
        'title' => 'Regular FC Jumat',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDays(2),
    ]);

    $leader = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $r1->id]);
    $member->assignRole(AppRole::MemberFc->value);

    // Rejects declined without reason, whitespace-only, or too short (< 3 chars)
    $this->actingAs($member)
        ->put(route('events.rsvp.update', $event->id), ['response' => EventRsvpResponse::Declined->value])
        ->assertSessionHasErrors('decline_reason');

    $this->actingAs($member)
        ->put(route('events.rsvp.update', $event->id), [
            'response' => EventRsvpResponse::Declined->value,
            'decline_reason' => '   ',
        ])
        ->assertSessionHasErrors('decline_reason');

    $this->actingAs($member)
        ->put(route('events.rsvp.update', $event->id), [
            'response' => EventRsvpResponse::Declined->value,
            'decline_reason' => 'ab',
        ])
        ->assertSessionHasErrors('decline_reason');

    // Member submits declined with valid reason
    $this->actingAs($member)
        ->put(route('events.rsvp.update', $event->id), [
            'response' => EventRsvpResponse::Declined->value,
            'decline_reason' => 'Sedang ujian kuliah malam',
        ])
        ->assertRedirect();

    $declinedRsvp = EventRsvp::query()->where('event_id', $event->id)->where('user_id', $member->id)->firstOrFail();
    expect($declinedRsvp->response)->toBe(EventRsvpResponse::Declined);
    expect($declinedRsvp->decline_reason)->toBe('Sedang ujian kuliah malam');

    // Member switches to going -> decline_reason automatically cleared to null
    $this->actingAs($member)
        ->put(route('events.rsvp.update', $event->id), ['response' => EventRsvpResponse::Going->value])
        ->assertRedirect();

    $goingRsvp = EventRsvp::query()->where('event_id', $event->id)->where('user_id', $member->id)->firstOrFail();
    expect($goingRsvp->response)->toBe(EventRsvpResponse::Going);
    expect($goingRsvp->decline_reason)->toBeNull();

    // Leader submits going
    $this->actingAs($leader)
        ->put(route('events.rsvp.update', $event->id), ['response' => EventRsvpResponse::Going->value])
        ->assertRedirect();

    // RSVP NEVER creates or modifies event_attendances
    expect(EventAttendance::query()->where('event_id', $event->id)->count())->toBe(0);

    // Member clears own RSVP
    $this->actingAs($member)
        ->delete(route('events.rsvp.destroy', $event->id))
        ->assertRedirect();

    expect(EventRsvp::query()->where('event_id', $event->id)->where('user_id', $member->id)->exists())->toBeFalse();
});

it('rejects RSVP with 403 on draft/done events and for cross-Rayon, pure Head, or pure Leader Wilayah users', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $r2 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1B', 'name' => 'Rayon 1B', 'slug' => 'rayon-1b']);
    $t1 = EventType::query()->create(['family_care_id' => $r1->id, 'name' => 'Regular']);

    $draftEvent = Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $t1->id,
        'title' => 'Draft FC',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->addDays(2),
    ]);
    $publishedEvent = Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $t1->id,
        'title' => 'Published FC',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDays(2),
    ]);
    $doneEvent = Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $t1->id,
        'title' => 'Done FC',
        'status' => EventStatus::Done,
        'scheduled_at' => now()->subDay(),
    ]);

    $memberR1 = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $r1->id]);
    $memberR1->assignRole(AppRole::MemberFc->value);

    $memberR2 = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $r2->id]);
    $memberR2->assignRole(AppRole::MemberFc->value);

    $pureHead = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $pureHead->assignRole(AppRole::HeadDepartFc->value);

    $pureWilayah = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $pureWilayah->assignRole(AppRole::LeaderWilayahFc->value);

    // Draft & Done blocked for same-Rayon member
    $this->actingAs($memberR1)->put(route('events.rsvp.update', $draftEvent->id), ['response' => 'going'])->assertForbidden();
    $this->actingAs($memberR1)->put(route('events.rsvp.update', $doneEvent->id), ['response' => 'going'])->assertForbidden();
    $this->actingAs($memberR1)->delete(route('events.rsvp.destroy', $doneEvent->id))->assertForbidden();

    // Cross-Rayon & non-Rayon-member leadership blocked on Published
    foreach ([$memberR2, $pureHead, $pureWilayah] as $outsider) {
        $this->actingAs($outsider)->put(route('events.rsvp.update', $publishedEvent->id), ['response' => 'going'])->assertForbidden();
        $this->actingAs($outsider)->delete(route('events.rsvp.destroy', $publishedEvent->id))->assertForbidden();
    }
});

it('hides total RSVP summary from Member FC, exposes decline_reason and targeted WhatsApp URLs to Leader Rayon FC, and excludes Participants', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $t1 = EventType::query()->create(['family_care_id' => $r1->id, 'name' => 'Regular']);

    $event = Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $t1->id,
        'title' => 'Regular FC Sabtu',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDays(2),
    ]);

    $leader = User::factory()->create(['name' => 'Leader Satu', 'wilayah_id' => $wil->id, 'family_care_id' => $r1->id, 'phone' => '081200000001', 'has_served_as_rayon_leader' => true]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $memberGoing = User::factory()->create(['name' => 'Anggota Hadir', 'wilayah_id' => $wil->id, 'family_care_id' => $r1->id, 'phone' => '081200000002']);
    $memberGoing->assignRole(AppRole::MemberFc->value);

    $memberDeclined = User::factory()->create(['name' => 'Anggota Izin', 'wilayah_id' => $wil->id, 'family_care_id' => $r1->id, 'phone' => '081200000003']);
    $memberDeclined->assignRole(AppRole::MemberFc->value);

    $memberPendingWithPhone = User::factory()->create(['name' => 'Anggota Belum WA', 'wilayah_id' => $wil->id, 'family_care_id' => $r1->id, 'phone' => '081200000004']);
    $memberPendingWithPhone->assignRole(AppRole::MemberFc->value);

    $memberPendingNoPhone = User::factory()->create(['name' => 'Anggota Tanpa HP', 'wilayah_id' => $wil->id, 'family_care_id' => $r1->id, 'phone' => null]);
    $memberPendingNoPhone->assignRole(AppRole::MemberFc->value);

    // Pure Participant (cannot log in) must NOT inflate pending count or receive WA reminder link
    $participant = User::factory()->create(['name' => 'Tamu Walk-in', 'wilayah_id' => $wil->id, 'family_care_id' => $r1->id, 'phone' => '081200000005', 'password' => null, 'is_whitelisted' => false]);
    $participant->assignRole(AppRole::Participant->value);

    EventRsvp::query()->create(['event_id' => $event->id, 'user_id' => $memberGoing->id, 'response' => EventRsvpResponse::Going, 'decline_reason' => null, 'responded_at' => now()]);
    EventRsvp::query()->create(['event_id' => $event->id, 'user_id' => $memberDeclined->id, 'response' => EventRsvpResponse::Declined, 'decline_reason' => 'Sedang luar kota bersama keluarga', 'responded_at' => now()]);

    // Member FC sees own declined RSVP + reason, total summary hidden (null)
    $this->actingAs($memberDeclined)
        ->get(route('events.show', $event->id))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('canRsvp', true)
            ->where('myRsvp', 'declined')
            ->where('myRsvpDeclineReason', 'Sedang luar kota bersama keluarga')
            ->where('rsvpSummary', null)
        );

    // Leader Rayon FC sees exact breakdown (1 going, 1 declined, 3 pending [leader + 2 pending members], participant excluded)
    $this->actingAs($leader)
        ->get(route('events.show', ['event' => $event->id, 'tab' => 'attendance']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('canManageEvents', true)
            ->where('rsvpSummary.going', 1)
            ->where('rsvpSummary.declined', 1)
            ->where('rsvpSummary.pending', 3)
            ->has('attendanceMembers', 6)
            ->where('attendanceMembers', function ($members) use ($memberGoing, $memberDeclined, $memberPendingWithPhone, $memberPendingNoPhone, $participant): bool {
                $col = collect($members);
                $going = $col->firstWhere('user_id', $memberGoing->id);
                $declined = $col->firstWhere('user_id', $memberDeclined->id);
                $pendingWa = $col->firstWhere('user_id', $memberPendingWithPhone->id);
                $pendingNoPhone = $col->firstWhere('user_id', $memberPendingNoPhone->id);
                $part = $col->firstWhere('user_id', $participant->id);

                return $going['rsvp_response'] === 'going'
                    && $going['rsvp_whatsapp_url'] === null
                    && $declined['rsvp_response'] === 'declined'
                    && $declined['rsvp_decline_reason'] === 'Sedang luar kota bersama keluarga'
                    && str_starts_with((string) $declined['rsvp_whatsapp_url'], 'https://wa.me/6281200000003?text=')
                    && str_starts_with((string) $pendingWa['rsvp_whatsapp_url'], 'https://wa.me/6281200000004?text=')
                    && $pendingNoPhone['rsvp_whatsapp_url'] === null
                    && $part['can_rsvp'] === false
                    && $part['rsvp_whatsapp_url'] === null;
            })
        );
});
