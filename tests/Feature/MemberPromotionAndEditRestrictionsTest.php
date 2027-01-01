<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\AttendanceStatus;
use App\Enums\EventStatus;
use App\Enums\MembershipChangeReason;
use App\Models\AccountInvitation;
use App\Models\Event;
use App\Models\EventAttendance;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('promotes a Participant with existing phone to Member FC, records history, and flashes activation invite', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $leader = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $participant = User::factory()->create([
        'name' => 'Tamu Setia',
        'phone' => '6281234000111',
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
        'password' => null,
        'is_whitelisted' => false,
        'is_active' => true,
        'became_member_at' => null,
    ]);
    $participant->assignRole(AppRole::Participant->value);

    $this->actingAs($leader)
        ->from(route('attendance.index'))
        ->post(route('members.promote', $participant))
        ->assertRedirect(route('attendance.index'))
        ->assertSessionHas('status')
        ->assertSessionHas('activation_invite', fn (array $invite): bool => ($invite['user_id'] ?? null) === $participant->id
            && ($invite['purpose'] ?? null) === 'activation');

    $participant->refresh()->load('roles');

    expect($participant->isMemberFc())->toBeTrue()
        ->and($participant->isParticipant())->toBeFalse()
        ->and($participant->is_whitelisted)->toBeTrue()
        ->and($participant->is_active)->toBeTrue()
        ->and($participant->became_member_at)->not->toBeNull()
        ->and($participant->phone)->toBe('6281234000111')
        ->and(AccountInvitation::query()->where('user_id', $participant->id)->whereNull('used_at')->exists())->toBeTrue();

    $history = FamilyCareMembershipHistory::query()
        ->where('user_id', $participant->id)
        ->where('reason', MembershipChangeReason::Promoted->value)
        ->first();

    expect($history)->not->toBeNull()
        ->and($history?->from_role)->toBe(AppRole::Participant->value)
        ->and($history?->to_role)->toBe(AppRole::MemberFc->value)
        ->and($history?->changed_by)->toBe($leader->id)
        ->and($history?->family_care_id)->toBe($fc->id)
        ->and($history?->wilayah_id)->toBe($wil->id);
});

it('requires a unique WhatsApp phone when promoting a Participant without a stored phone', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $leader = User::factory()->create([
        'phone' => '6281111111111',
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
    ]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $participant = User::factory()->create([
        'name' => 'Tamu Tanpa WA',
        'phone' => null,
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
        'password' => null,
        'is_whitelisted' => false,
    ]);
    $participant->assignRole(AppRole::Participant->value);

    // Missing phone rejected
    $this->actingAs($leader)
        ->post(route('members.promote', $participant), [])
        ->assertSessionHasErrors('phone');

    // Duplicate phone rejected
    $this->actingAs($leader)
        ->post(route('members.promote', $participant), ['phone' => '081111111111'])
        ->assertSessionHasErrors('phone');

    // Unique phone normalized and succeeds
    $this->actingAs($leader)
        ->post(route('members.promote', $participant), ['phone' => '0812-9999-8888'])
        ->assertRedirect()
        ->assertSessionHas('activation_invite');

    $participant->refresh()->load('roles');
    expect($participant->phone)->toBe('6281299998888')
        ->and($participant->isMemberFc())->toBeTrue();
});

it('rejects promoting Participant without Rayon placement or out-of-scope / non-Participant targets', function (): void {
    $wil1 = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $wil2 = Wilayah::query()->create(['code' => 'WIL-2', 'name' => 'Wilayah 2', 'slug' => 'wilayah-2']);
    $fc1 = FamilyCare::query()->create(['wilayah_id' => $wil1->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $fc2 = FamilyCare::query()->create(['wilayah_id' => $wil2->id, 'code' => 'FC-2A', 'name' => 'Rayon 2A', 'slug' => 'rayon-2a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $wilLeader1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $wilLeader1->assignRole(AppRole::LeaderWilayahFc->value);

    $rayonLeader1 = User::factory()->create(['wilayah_id' => $wil1->id, 'family_care_id' => $fc1->id]);
    $rayonLeader1->assignRole(AppRole::LeaderRayonFc->value);

    $orphanParticipant = User::factory()->create([
        'phone' => '6281200001111',
        'wilayah_id' => null,
        'family_care_id' => null,
        'is_whitelisted' => false,
    ]);
    $orphanParticipant->assignRole(AppRole::Participant->value);

    $otherRayonParticipant = User::factory()->create([
        'phone' => '6281200002222',
        'wilayah_id' => $wil2->id,
        'family_care_id' => $fc2->id,
        'is_whitelisted' => false,
    ]);
    $otherRayonParticipant->assignRole(AppRole::Participant->value);

    $existingMember = User::factory()->create([
        'phone' => '6281200003333',
        'wilayah_id' => $wil1->id,
        'family_care_id' => $fc1->id,
        'is_whitelisted' => true,
    ]);
    $existingMember->assignRole(AppRole::MemberFc->value);

    // Participant without family_care_id -> validation error
    $this->actingAs($head)
        ->post(route('members.promote', $orphanParticipant))
        ->assertSessionHasErrors('family_care_id');

    // Out of scope -> 403
    $this->actingAs($rayonLeader1)
        ->post(route('members.promote', $otherRayonParticipant))
        ->assertForbidden();

    $this->actingAs($wilLeader1)
        ->post(route('members.promote', $otherRayonParticipant))
        ->assertForbidden();

    // Non-Participant target -> 403
    $this->actingAs($rayonLeader1)
        ->post(route('members.promote', $existingMember))
        ->assertForbidden();
});

it('ignores personal fields and password on members.update for all leader levels while owner can still edit on /profile', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $head = User::factory()->create(['wilayah_id' => null, 'family_care_id' => null]);
    $head->assignRole(AppRole::HeadDepartFc->value);

    $wilLeader = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => null, 'has_served_as_rayon_leader' => true]);
    $wilLeader->assignRole(AppRole::LeaderWilayahFc->value);

    $rayonLeader = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $rayonLeader->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create([
        'name' => 'Nama Awal',
        'phone' => '6281234567890',
        'email' => 'asli@historymaker.test',
        'birth_date' => '2001-05-10',
        'instagram_handle' => 'akun.asli',
        'district' => 'Tembalang',
        'sub_district' => 'Bulusan',
        'address' => 'Jl. Asli No. 1',
        'password' => Hash::make('original-pass-123'),
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
        'is_whitelisted' => true,
        'is_active' => true,
    ]);
    $member->assignRole(AppRole::MemberFc->value);

    foreach ([$rayonLeader, $wilLeader, $head] as $idx => $actor) {
        $this->actingAs($actor)
            ->patch(route('members.update', $member), [
                'name' => "Nama Koreksi {$idx}",
                'role' => AppRole::MemberFc->value,
                'phone' => '081234567890',
                'is_active' => true,
                'email' => "override{$idx}@example.com",
                'birth_date' => '1999-12-31',
                'instagram_handle' => "@override{$idx}",
                'district' => 'Pedurungan',
                'sub_district' => 'Tlogosari Kulon',
                'address' => 'Jl. Palsu No. 99',
                'password' => 'hacked-password-999',
            ])
            ->assertRedirect();

        $member->refresh();
        expect($member->name)->toBe("Nama Koreksi {$idx}")
            ->and($member->email)->toBe('asli@historymaker.test')
            ->and($member->birth_date?->toDateString())->toBe('2001-05-10')
            ->and($member->instagram_handle)->toBe('akun.asli')
            ->and($member->district)->toBe('Tembalang')
            ->and($member->sub_district)->toBe('Bulusan')
            ->and($member->address)->toBe('Jl. Asli No. 1')
            ->and(Hash::check('original-pass-123', (string) $member->password))->toBeTrue();
    }

    // Owner remains able to edit personal profile fields via /profile
    $this->actingAs($member)
        ->patch(route('profile.update-info'), [
            'email' => 'baru@historymaker.test',
            'birth_date' => '2001-06-15',
            'instagram_handle' => '@akun.baru',
            'district' => 'Banyumanik',
            'sub_district' => 'Srondol Wetan',
            'address' => 'Jl. Baru No. 20',
        ])
        ->assertRedirect(route('profile.show'));

    $member->refresh();
    expect($member->email)->toBe('baru@historymaker.test')
        ->and($member->birth_date?->toDateString())->toBe('2001-06-15')
        ->and($member->instagram_handle)->toBe('akun.baru')
        ->and($member->district)->toBe('Banyumanik')
        ->and($member->sub_district)->toBe('Srondol Wetan')
        ->and($member->address)->toBe('Jl. Baru No. 20');
});

it('includes phone and can_promote in /attendance shepherdRadar and matrixRows without lazy loading', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);
    $eventType = EventType::query()->create(['family_care_id' => $fc->id, 'name' => 'Pertemuan Sel', 'slug' => 'pertemuan-sel']);

    $leader = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $participant = User::factory()->create([
        'name' => 'Tamu Rajin',
        'phone' => '6281234560001',
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
        'joined_at' => now()->subDays(30)->toDateString(),
    ]);
    $participant->assignRole(AppRole::Participant->value);

    $event = Event::query()->create([
        'family_care_id' => $fc->id,
        'event_type_id' => $eventType->id,
        'title' => 'Meet Selesai',
        'status' => EventStatus::Done->value,
        'scheduled_at' => now()->subDays(3),
        'created_by' => $leader->id,
    ]);

    EventAttendance::query()->create([
        'family_care_id' => $fc->id,
        'event_id' => $event->id,
        'user_id' => $participant->id,
        'status' => AttendanceStatus::Present->value,
        'checked_in_by' => $leader->id,
        'checked_in_at' => now()->subDays(3),
    ]);

    $this->actingAs($leader)
        ->get(route('attendance.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Attendance/Index')
            ->has('shepherdRadar.participant_top_5', 1)
            ->where('shepherdRadar.participant_top_5.0.user_id', $participant->id)
            ->where('shepherdRadar.participant_top_5.0.phone', '6281234560001')
            ->where('shepherdRadar.participant_top_5.0.can_promote', true)
            ->where('matrixRows', fn ($rows): bool => collect($rows)->contains(
                fn (array $row): bool => $row['user_id'] === $participant->id
                    && $row['can_promote'] === true
                    && $row['phone'] === '6281234560001'
            ))
        );
});
