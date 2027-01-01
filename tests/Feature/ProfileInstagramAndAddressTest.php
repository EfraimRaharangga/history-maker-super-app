<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Enums\EventStatus;
use App\Models\Event;
use App\Models\FamilyCare;
use App\Models\User;
use App\Models\Wilayah;
use App\Support\InstagramHandleNormalizer;
use Database\Seeders\RoleSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
});

it('normalizes and validates instagram handles correctly', function (): void {
    expect(InstagramHandleNormalizer::normalize(null))->toBeNull();
    expect(InstagramHandleNormalizer::normalize('   '))->toBeNull();
    expect(InstagramHandleNormalizer::normalize('@HistoryMaker.ID'))->toBe('historymaker.id');
    expect(InstagramHandleNormalizer::normalize('  @User.Name_1  '))->toBe('user.name_1');
    expect(InstagramHandleNormalizer::normalize('https://instagram.com/user.name/?igsh=123'))->toBe('user.name');
    expect(InstagramHandleNormalizer::normalize('www.instagram.com/user_name/'))->toBe('user_name');
    expect(InstagramHandleNormalizer::normalize('https://instagr.am/hm.semarang'))->toBe('hm.semarang');
    expect(InstagramHandleNormalizer::normalize('https://instagram.com/'))->toBeNull();

    expect(InstagramHandleNormalizer::isValid('user.name_1'))->toBeTrue();
    expect(InstagramHandleNormalizer::isValid('invalid-char'))->toBeFalse();
    expect(InstagramHandleNormalizer::isValid('bad!name'))->toBeFalse();
    expect(InstagramHandleNormalizer::isValid(str_repeat('a', 31)))->toBeFalse();
    expect(InstagramHandleNormalizer::isValid(str_repeat('a', 30)))->toBeTrue();

    expect(InstagramHandleNormalizer::toProfileUrl('https://instagram.com/@HM.FC_01'))
        ->toBe('https://instagram.com/hm.fc_01');
    expect(InstagramHandleNormalizer::toProfileUrl('invalid-handle'))->toBeNull();
});

it('allows users to update and clear instagram and domicile address on /profile', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $member = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
    ]);
    $member->assignRole(AppRole::MemberFc->value);

    // Reject invalid handle
    $this->actingAs($member)
        ->patch(route('profile.update-info'), [
            'instagram_handle' => '@invalid-handle!',
        ])
        ->assertSessionHasErrors('instagram_handle');

    // Save normalized instagram + address fields
    $this->actingAs($member)
        ->patch(route('profile.update-info'), [
            'instagram_handle' => 'https://instagram.com/Budi.Santoso_1/?igsh=abc',
            'district' => '  Tembalang  ',
            'sub_district' => '  Bulusan  ',
            'address' => '  Jl. Banjarsari No. 10, dekat mushola  ',
        ])
        ->assertRedirect();

    $member->refresh();
    expect($member->instagram_handle)->toBe('budi.santoso_1');
    expect($member->district)->toBe('Tembalang');
    expect($member->sub_district)->toBe('Bulusan');
    expect($member->address)->toBe('Jl. Banjarsari No. 10, dekat mushola');

    $this->actingAs($member)
        ->get(route('profile.show'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Profile/Index')
            ->where('profile.instagram_handle', 'budi.santoso_1')
            ->where('profile.instagram_url', 'https://instagram.com/budi.santoso_1')
            ->where('profile.district', 'Tembalang')
            ->where('profile.sub_district', 'Bulusan')
            ->where('profile.address', 'Jl. Banjarsari No. 10, dekat mushola')
            ->where('profile.formatted_address', 'Jl. Banjarsari No. 10, dekat mushola, Bulusan, Tembalang')
            ->where('profile.google_maps_url', fn ($url) => is_string($url) && str_starts_with($url, 'https://www.google.com/maps/search/'))
        );

    // Clear fields back to null
    $this->actingAs($member)
        ->patch(route('profile.update-info'), [
            'instagram_handle' => '   ',
            'district' => '',
            'sub_district' => '',
            'address' => '',
        ])
        ->assertRedirect();

    $member->refresh();
    expect($member->instagram_handle)->toBeNull();
    expect($member->district)->toBeNull();
    expect($member->sub_district)->toBeNull();
    expect($member->address)->toBeNull();
});

it('allows authorized leaders to edit and inspect instagram and address on /members while keeping them private from peer Member FC', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $leader = User::factory()->create([
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
    ]);
    $leader->assignRole(AppRole::LeaderRayonFc->value);

    $member = User::factory()->create([
        'name' => 'Anggota Rahasia',
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
        'phone' => '6281234567890',
    ]);
    $member->assignRole(AppRole::MemberFc->value);

    $peer = User::factory()->create([
        'name' => 'Teman Satu Rayon',
        'wilayah_id' => $wil->id,
        'family_care_id' => $fc->id,
    ]);
    $peer->assignRole(AppRole::MemberFc->value);

    $event = Event::query()->create([
        'family_care_id' => $fc->id,
        'title' => 'Ibadah Rayon 1A',
        'event_type' => 'Regular Meet',
        'status' => EventStatus::Published,
        'scheduled_at' => now()->addDays(2),
        'duration_minutes' => 90,
        'location' => 'Semarang',
    ]);

    // Owner updates own instagram and address via /profile
    $this->actingAs($member)
        ->patch(route('profile.update-info'), [
            'instagram_handle' => '@Anggota.FC',
            'district' => 'Pedurungan',
            'sub_district' => 'Tlogosari Kulon',
            'address' => 'Jl. Satrio Wibowo No. 5',
        ])
        ->assertRedirect();

    // Leader cannot overwrite personal instagram and address via /members/{member}
    $this->actingAs($leader)
        ->patch(route('members.update', $member->id), [
            'name' => 'Anggota Rahasia',
            'role' => AppRole::MemberFc->value,
            'phone' => '081234567890',
            'is_active' => true,
            'instagram_handle' => '@Should.Be.Ignored',
            'district' => 'Banyumanik',
            'sub_district' => 'Ngesrep',
            'address' => 'Jl. Diabaikan No. 99',
        ])
        ->assertRedirect();

    $member->refresh();
    expect($member->instagram_handle)->toBe('anggota.fc');
    expect($member->district)->toBe('Pedurungan');
    expect($member->sub_district)->toBe('Tlogosari Kulon');
    expect($member->address)->toBe('Jl. Satrio Wibowo No. 5');

    // Leader sees full details and links on /members
    $this->actingAs($leader)
        ->get(route('members.index', ['search' => 'Anggota Rahasia']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Members/Index')
            ->where('members.0.instagram_handle', 'anggota.fc')
            ->where('members.0.instagram_url', 'https://instagram.com/anggota.fc')
            ->where('members.0.district', 'Pedurungan')
            ->where('members.0.sub_district', 'Tlogosari Kulon')
            ->where('members.0.address', 'Jl. Satrio Wibowo No. 5')
            ->where('members.0.formatted_address', 'Jl. Satrio Wibowo No. 5, Tlogosari Kulon, Pedurungan')
            ->where('members.0.google_maps_url', fn ($url) => is_string($url) && str_contains($url, 'google.com/maps/search'))
            ->where('members.0.whatsapp_url', fn ($url) => is_string($url) && str_contains($url, 'wa.me/6281234567890'))
        );

    // Peer Member FC gets 403 on /members
    $this->actingAs($peer)->get(route('members.index'))->assertForbidden();

    // Peer Member FC viewing /events/{event} receives zero domicile address fields
    $response = $this->actingAs($peer)->get(route('events.show', $event->id))->assertOk();
    $json = json_encode($response->viewData('page'));
    expect($json)->not->toContain('Jl. Satrio Wibowo No. 5');
    expect($json)->not->toContain('Tlogosari Kulon');
    expect($json)->not->toContain('Pedurungan');
});
