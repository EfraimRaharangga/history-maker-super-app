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
use Inertia\Testing\AssertableInertia as Assert;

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
        ->assertRedirect(route('members.index'))
        ->assertSessionHas('activation_invite');

    $created->refresh()->load('roles');
    expect($created->isMemberFc())->toBeTrue()
        ->and($created->password)->toBeNull()
        ->and($created->became_member_at)->not->toBeNull()
        ->and(FamilyCareMembershipHistory::query()->where('user_id', $created->id)->count())->toBe(2);

    // 2. Once user has an active password, Leader Rayon 1 generates a 1-hour password reset link (old password remains active until used)
    $created->forceFill(['password' => Hash::make('memberpass123')])->save();
    $this->actingAs($leader1)
        ->post(route('members.reset-password', $created))
        ->assertRedirect()
        ->assertSessionHas('activation_invite', fn (array $invite): bool => ($invite['purpose'] ?? null) === 'password_reset'
            && str_contains((string) ($invite['activation_url'] ?? ''), '/reset-password/'));
    expect(Hash::check('memberpass123', $created->fresh()->password))->toBeTrue();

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

    // 2. Leader 1 creates event without status/duration -> defaults to Draft, duration_minutes 90, no PIN
    $this->actingAs($leader1)
        ->post(route('events.store'), [
            'title' => 'Rayon 1A Gathering',
            'event_type_id' => $type1->id,
            'scheduled_at' => now()->addDay()->format('Y-m-d H:i:s'),
            'location' => 'Basecamp Tembalang',
        ])
        ->assertRedirect();

    $event1 = Event::query()->where('title', 'Rayon 1A Gathering')->firstOrFail();
    expect($event1->status)->toBe(EventStatus::Draft)
        ->and($event1->duration_minutes)->toBe(90)
        ->and($event1->feedback_pin)->toBeNull();

    // Invalid forward skip draft -> done rejected
    $this->actingAs($leader1)
        ->patch(route('events.status.update', $event1), ['status' => EventStatus::Done->value])
        ->assertSessionHasErrors('status');

    // Dedicated updateStatus: draft -> published auto-generates 4-digit active PIN
    $this->actingAs($leader1)
        ->patch(route('events.status.update', $event1), ['status' => EventStatus::Published->value])
        ->assertRedirect(route('events.show', ['event' => $event1->id, 'tab' => 'detail']));

    $event1->refresh();
    expect($event1->status)->toBe(EventStatus::Published)
        ->and($event1->isPinActive())->toBeTrue()
        ->and(strlen((string) $event1->feedback_pin))->toBe(4);

    // update() detail preserves current status even if a status field is spoofed
    $this->actingAs($leader1)
        ->post(route('events.update.post', $event1), [
            'title' => $event1->title,
            'event_type_id' => $type1->id,
            'status' => EventStatus::Draft->value,
            'scheduled_at' => $event1->scheduled_at->format('Y-m-d\TH:i'),
        ])
        ->assertRedirect(route('events.show', ['event' => $event1->id, 'tab' => 'manage']));
    expect($event1->fresh()->status)->toBe(EventStatus::Published);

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

    // 5. Transition event to Done via dedicated status endpoint -> permanently locks all mutations (403)
    $this->actingAs($leader1)
        ->patch(route('events.status.update', $event1), ['status' => EventStatus::Done->value])
        ->assertRedirect(route('events.show', ['event' => $event1->id, 'tab' => 'detail']));

    $event1->refresh();
    expect($event1->isDone())->toBeTrue()
        ->and($event1->isPinActive())->toBeFalse();

    $this->actingAs($leader1)->patch(route('events.status.update', $event1), [
        'status' => EventStatus::Published->value,
    ])->assertForbidden();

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

it('handles dual-role Leader Wilayah+Rayon preservation, invalid role filters, bootstrap flag toggle, required assignments, and forceDelete reuse on /members', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    // Invalid role filter does not throw ValueError
    $this->actingAs($head)
        ->get(route('members.index', ['role' => 'nonexistent_role']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Members/Index')
            ->has('pagination')
            ->where('pagination.per_page', 25)
        );

    // Dual role Leader Wilayah + Leader Rayon preserved on edit when also_leader_rayon_fc omitted
    $dual = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $dual->syncRoles([AppRole::LeaderWilayahFc->value, AppRole::LeaderRayonFc->value]);

    $this->actingAs($head)
        ->patch(route('members.update', $dual), [
            'name' => 'Dual Updated',
            'role' => AppRole::LeaderWilayahFc->value,
            'wilayah_id' => $wil->id,
            'family_care_id' => $r1->id,
            'phone' => $dual->phone,
            'is_active' => true,
        ])
        ->assertRedirect(route('members.index'));

    $dual->refresh()->load('roles');
    expect($dual->isLeaderWilayahFc())->toBeTrue()
        ->and($dual->isLeaderRayonFc())->toBeTrue();

    // Toggling also_leader_rayon_fc to false cleanly removes Leader Rayon FC
    $this->actingAs($head)
        ->patch(route('members.update', $dual), [
            'name' => 'Wilayah Only',
            'role' => AppRole::LeaderWilayahFc->value,
            'wilayah_id' => $wil->id,
            'family_care_id' => $r1->id,
            'also_leader_rayon_fc' => false,
            'phone' => $dual->phone,
            'is_active' => true,
        ])
        ->assertRedirect(route('members.index'));

    $dual->refresh()->load('roles');
    expect($dual->isLeaderWilayahFc())->toBeTrue()
        ->and($dual->isLeaderRayonFc())->toBeFalse();

    // Head can turn off has_served_as_rayon_leader bootstrap flag when not actively Leader Rayon FC
    $member = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $member->assignRole(AppRole::MemberFc->value);

    $this->actingAs($head)
        ->patch(route('members.update', $member), [
            'name' => $member->name,
            'role' => AppRole::MemberFc->value,
            'wilayah_id' => $wil->id,
            'family_care_id' => $r1->id,
            'phone' => $member->phone,
            'has_served_as_rayon_leader' => false,
            'is_active' => true,
        ])
        ->assertRedirect(route('members.index'));

    expect($member->fresh()->has_served_as_rayon_leader)->toBeFalse();

    // Validation requires family_care_id for Member FC and wilayah_id for Leader Wilayah FC
    $this->actingAs($head)
        ->post(route('members.store'), [
            'name' => 'No Rayon',
            'role' => AppRole::MemberFc->value,
            'phone' => '081900001111',
            'password' => 'password123',
            'is_active' => true,
        ])
        ->assertSessionHasErrors('family_care_id');

    $this->actingAs($head)
        ->post(route('members.store'), [
            'name' => 'No Wilayah',
            'role' => AppRole::LeaderWilayahFc->value,
            'phone' => '081900002222',
            'password' => 'password123',
            'has_served_as_rayon_leader' => true,
            'is_active' => true,
        ])
        ->assertSessionHasErrors('wilayah_id');

    // Deleting a member with zero attendances uses forceDelete() and frees UNIQUE phone/email
    $temp = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'phone' => '628188887777',
        'email' => 'reuse@historymaker.test',
    ]);
    $temp->assignRole(AppRole::MemberFc->value);

    $this->actingAs($head)->delete(route('members.destroy', $temp))->assertRedirect(route('members.index'));
    expect(User::withTrashed()->find($temp->id))->toBeNull();

    $this->actingAs($head)
        ->post(route('members.store'), [
            'name' => 'Reused Contact',
            'role' => AppRole::MemberFc->value,
            'family_care_id' => $r1->id,
            'phone' => '08188887777',
            'email' => 'reuse@historymaker.test',
            'password' => 'password123',
            'is_active' => true,
        ])
        ->assertRedirect(route('members.index'));
});

it('clears feedback PIN on Done, restricts gdrive URL schemes, rejects duplicate EventType per Rayon, exposes donePagination, and tailors quickAddParticipant flash', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $r1 = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $type = EventType::query()->create(['family_care_id' => $r1->id, 'name' => 'Komsel']);

    $leader = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $r1->id,
        'has_served_as_rayon_leader' => true,
    ]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    // Duplicate EventType rejected per Rayon
    $this->actingAs($leader)
        ->post(route('event-types.store'), ['name' => 'Komsel'])
        ->assertSessionHasErrors('name');

    // Non-HTTP gdrive_archive_url rejected
    $this->actingAs($leader)
        ->post(route('events.store'), [
            'title' => 'Unsafe Link',
            'event_type_id' => $type->id,
            'status' => EventStatus::Published->value,
            'scheduled_at' => now()->addDays(2)->format('Y-m-d\TH:i'),
            'gdrive_archive_url' => 'ftp://example.com/archive',
        ])
        ->assertSessionHasErrors('gdrive_archive_url');

    // Event with PIN cleared when transitioned to Done
    $ev = Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $type->id,
        'title' => 'Ready To Lock',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDay(),
        'feedback_pin' => '4567',
        'pin_expires_at' => now()->addHours(24),
    ]);

    // quickAddParticipant with mark_present=false omits "dan dicatat hadir"
    $this->actingAs($leader)
        ->post(route('events.participants.quick', $ev), [
            'name' => 'Tamu Tanpa Hadir',
            'phone' => '081955554444',
            'mark_present' => false,
        ])
        ->assertRedirect()
        ->assertSessionHas('status', fn (?string $msg): bool => is_string($msg) && ! str_contains($msg, 'dan dicatat hadir'));

    $this->actingAs($leader)
        ->patch(route('events.status.update', $ev), [
            'status' => EventStatus::Done->value,
        ])
        ->assertRedirect();

    $ev->refresh();
    expect($ev->feedback_pin)->toBeNull()
        ->and($ev->pin_expires_at)->toBeNull();

    // Past-date Draft can still be published via events.status.update
    $pastDraft = Event::query()->create([
        'family_care_id' => $r1->id,
        'event_type_id' => $type->id,
        'title' => 'Past Draft Meet',
        'status' => EventStatus::Draft,
        'scheduled_at' => now()->subHours(2),
    ]);
    $this->actingAs($leader)
        ->patch(route('events.status.update', $pastDraft), ['status' => EventStatus::Published->value])
        ->assertRedirect();
    expect($pastDraft->fresh()->status)->toBe(EventStatus::Published)
        ->and($pastDraft->fresh()->isPinActive())->toBeTrue();

    // /events exposes pagination (25/page)
    $this->actingAs($leader)
        ->get(route('events.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Events/Index')
            ->has('pagination')
            ->where('pagination.per_page', 25)
        );
});
