<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\EventStatus;
use App\Models\Event;
use App\Models\EventAttendance;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('enforces tiered /members permissions across Head Depart FC, Leader Wilayah FC, and Leader Rayon FC', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $r2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $leaderWil1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $leaderWil1->assignRole(AppRole::LeaderWilayahFc->value);

    $leader1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $leader1->assignRole(AppRole::LeaderRayonFc->value);

    $fellowLeader1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id, 'has_served_as_rayon_leader' => true]);
    $fellowLeader1->assignRole(AppRole::LeaderRayonFc->value);

    $memberR2 = User::factory()->create(['wilayah_id' => $wil2->id, 'family_care_id' => $r2->id]);
    $memberR2->assignRole(AppRole::MemberFc->value);

    // 1. Leader Rayon 1 creates a Participant, then promotes to Member FC (recording history)
    $this->actingAs($leader1)
        ->post(route('members.store'), [
            'name' => 'Tamu Baru Rayon 1',
            'role' => AppRole::Participant->value,
            'phone' => '0817-1111-2222',
            'birth_date' => '2003-07-19',
            'is_active' => true,
        ])
        ->assertRedirect(route('members.index'));

    $created = User::query()->where('phone', '6281711112222')->firstOrFail();
    expect($created->birth_date?->toDateString())->toBe('2003-07-19')
        ->and($created->isParticipant())->toBeTrue();

    $this->actingAs($leader1)
        ->patch(route('members.update', $created), [
            'name' => 'Anggota Baru Rayon 1',
            'role' => AppRole::MemberFc->value,
            'phone' => '081711112222',
            'password' => 'memberpass123',
            'is_active' => true,
        ])
        ->assertRedirect(route('members.index'));

    $created->refresh()->load('roles');
    expect($created->isMemberFc())->toBeTrue()
        ->and($created->became_member_at)->not->toBeNull()
        ->and(FamilyCareMembershipHistory::query()->where('user_id', $created->id)->count())->toBe(2);

    // 2. Leader Rayon 1 can reset password of Member FC 1
    $this->actingAs($leader1)
        ->post(route('members.reset-password', $created), [
            'password' => 'newpass999',
            'password_confirmation' => 'newpass999',
        ])
        ->assertRedirect();
    expect(Hash::check('newpass999', $created->fresh()->password))->toBeTrue();

    // 3. Leader Rayon 1 CANNOT edit fellow Leader Rayon 1 or Member in Rayon 2 (403)
    $this->actingAs($leader1)
        ->patch(route('members.update', $fellowLeader1), [
            'name' => 'Hacked Leader',
            'role' => AppRole::MemberFc->value,
            'phone' => $fellowLeader1->phone,
            'is_active' => false,
        ])
        ->assertForbidden();

    $this->actingAs($leader1)
        ->delete(route('members.destroy', $memberR2))
        ->assertForbidden();

    // 4. Leader Wilayah 1 CANNOT edit Member in Wilayah 2 (403)
    $this->actingAs($leaderWil1)
        ->delete(route('members.destroy', $memberR2))
        ->assertForbidden();

    // 5. Head Depart FC CAN transfer Member from Rayon 2 to Rayon 1
    $this->actingAs($head)
        ->patch(route('members.update', $memberR2), [
            'name' => $memberR2->name,
            'role' => AppRole::MemberFc->value,
            'wilayah_id' => $wil1->id,
            'family_care_id' => $r1->id,
            'phone' => $memberR2->phone,
            'is_active' => true,
        ])
        ->assertRedirect(route('members.index'));

    $memberR2->refresh();
    expect($memberR2->wilayah_id)->toBe($wil1->id)
        ->and($memberR2->family_care_id)->toBe($r1->id);
});

it('rejects past-date event creation, allows highlight uploads while Published, and permanently locks Done events', function (): void {
    Storage::fake('public');

    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $r2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);
    $type1 = EventType::query()->create(['family_care_id' => $r1->id, 'name' => 'Regular FC']);
    $type2 = EventType::query()->create(['family_care_id' => $r2->id, 'name' => 'Regular FC']);

    $leader1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $leader1->assignRole(AppRole::LeaderRayonFc->value);

    $member1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $r1->id]);
    $member1->assignRole(AppRole::MemberFc->value);

    $eventR2 = Event::query()->create([
        'family_care_id' => $r2->id,
        'event_type_id' => $type2->id,
        'title' => 'Rahasia Rayon 2',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDay(),
    ]);

    // 1. Reject creating event in the past
    $this->actingAs($leader1)
        ->post(route('events.store'), [
            'title' => 'Acara Masa Lalu',
            'event_type_id' => $type1->id,
            'status' => EventStatus::Published->value,
            'scheduled_at' => now()->subDay()->format('Y-m-d H:i:s'),
        ])
        ->assertSessionHasErrors('scheduled_at');

    // 2. Leader 1 creates Published event -> PIN 4-digit auto-generated
    $this->actingAs($leader1)
        ->post(route('events.store'), [
            'title' => 'Rayon 1A Gathering',
            'event_type_id' => $type1->id,
            'status' => EventStatus::Published->value,
            'scheduled_at' => now()->addDay()->format('Y-m-d H:i:s'),
            'location' => 'Basecamp Tembalang',
        ])
        ->assertRedirect();

    $event1 = Event::query()->where('title', 'Rayon 1A Gathering')->firstOrFail();
    expect($event1->isPinActive())->toBeTrue()
        ->and(strlen((string) $event1->feedback_pin))->toBe(4);

    // 3. Upload highlight photo while Published
    $this->actingAs($leader1)
        ->post(route('events.photos.store', $event1), [
            'photos' => [UploadedFile::fake()->image('highlight.jpg', 800, 600)],
        ])
        ->assertRedirect(route('events.show', ['event' => $event1->id, 'tab' => 'manage']));

    expect($event1->photos()->count())->toBe(1);
    $photo = $event1->photos()->firstOrFail();

    // 4. Quick-Add Walk-in Participant with birth_date records attendance immediately
    $this->actingAs($leader1)
        ->post(route('events.participants.quick', $event1), [
            'name' => 'Bella Tamu',
            'phone' => '0818-2222-3333',
            'birth_date' => '2004-11-05',
            'mark_present' => true,
        ])
        ->assertRedirect(route('events.show', ['event' => $event1->id, 'tab' => 'attendance']));

    $guest = User::query()->where('phone', '6281822223333')->firstOrFail();
    expect($guest->birth_date?->toDateString())->toBe('2004-11-05')
        ->and($guest->isParticipant())->toBeTrue()
        ->and(EventAttendance::query()->where('event_id', $event1->id)->where('user_id', $guest->id)->exists())->toBeTrue();

    // 5. Transition event to Done -> permanently locks all mutations (403)
    $this->actingAs($leader1)
        ->post(route('events.update.post', $event1), [
            'title' => $event1->title,
            'event_type_id' => $type1->id,
            'status' => EventStatus::Done->value,
            'scheduled_at' => $event1->scheduled_at->format('Y-m-d\TH:i'),
            'duration_minutes' => 90,
        ])
        ->assertRedirect(route('events.show', ['event' => $event1->id, 'tab' => 'detail']));

    $event1->refresh();
    expect($event1->isDone())->toBeTrue()
        ->and($event1->isPinActive())->toBeFalse();

    $this->actingAs($leader1)->post(route('events.update.post', $event1), [
        'title' => 'Edit After Done',
        'event_type_id' => $type1->id,
        'status' => EventStatus::Published->value,
        'scheduled_at' => now()->addDays(2)->format('Y-m-d\TH:i'),
    ])->assertForbidden();

    $this->actingAs($leader1)->post(route('events.attendance.store', $event1), [
        'records' => [['user_id' => $member1->id, 'status' => 'present']],
    ])->assertForbidden();

    $this->actingAs($leader1)->post(route('events.photos.store', $event1), [
        'photos' => [UploadedFile::fake()->image('late.jpg')],
    ])->assertForbidden();

    $this->actingAs($leader1)->delete(route('events.photos.destroy', [$event1, $photo]))->assertForbidden();
    $this->actingAs($leader1)->delete(route('events.destroy', $event1))->assertForbidden();

    // 6. Member FC view-only & cross-Rayon 404
    $this->actingAs($member1)->get(route('events.show', $event1))->assertOk();
    $this->actingAs($member1)->post(route('events.store'), ['title' => 'Hack'])->assertForbidden();
    $this->actingAs($leader1)->get(route('events.show', $eventR2))->assertNotFound();
});
