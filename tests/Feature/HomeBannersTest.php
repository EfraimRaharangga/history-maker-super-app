<?php

declare(strict_types=1);

use App\Enums\AppRole;
use App\Models\FamilyCare;
use App\Models\HomeBanner;
use App\Models\User;
use App\Models\Wilayah;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(RoleSeeder::class);
    Storage::fake('public');
});

it('restricts /head/banners strictly to Head Depart FC and supports compressed image CRUD with file cleanup', function (): void {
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

    // Non-Head roles receive 403
    foreach ([$wilLeader, $rayonLeader, $member] as $denied) {
        $this->actingAs($denied)->get(route('head.banners.index'))->assertForbidden();
        $this->actingAs($denied)->post(route('head.banners.store'), [
            'title' => 'Ilegal',
            'image' => UploadedFile::fake()->image('banner.jpg', 1200, 525),
        ])->assertForbidden();
    }

    // Head creates banner
    $this->actingAs($head)
        ->post(route('head.banners.store'), [
            'title' => 'Ibadah Thrive Desember',
            'link_url' => '/events/all',
            'sort_order' => 1,
            'is_active' => true,
            'image' => UploadedFile::fake()->image('thrive.jpg', 1400, 600),
        ])
        ->assertRedirect();

    $banner = HomeBanner::query()->where('title', 'Ibadah Thrive Desember')->firstOrFail();
    $oldPath = $banner->image_path;
    Storage::disk('public')->assertExists($oldPath);

    // Rejects javascript: pseudo-URL
    $this->actingAs($head)
        ->post(route('head.banners.update', $banner->id), [
            'title' => 'Unsafe Link',
            'link_url' => 'javascript:alert(1)',
        ])
        ->assertSessionHasErrors('link_url');

    // Head updates banner and replaces image (deletes old file)
    $this->actingAs($head)
        ->post(route('head.banners.update', $banner->id), [
            'title' => 'Ibadah Thrive Updated',
            'link_url' => 'https://historymaker.id',
            'sort_order' => 0,
            'is_active' => true,
            'image' => UploadedFile::fake()->image('thrive-new.png', 1400, 600),
        ])
        ->assertRedirect();

    $banner->refresh();
    expect($banner->title)->toBe('Ibadah Thrive Updated');
    expect($banner->image_path)->not->toBe($oldPath);
    Storage::disk('public')->assertMissing($oldPath);
    Storage::disk('public')->assertExists($banner->image_path);

    // Head deletes banner (removes stored image)
    $newPath = $banner->image_path;
    $this->actingAs($head)
        ->delete(route('head.banners.destroy', $banner->id))
        ->assertRedirect();

    Storage::disk('public')->assertMissing($newPath);
    expect(HomeBanner::query()->count())->toBe(0);
});

it('limits Home carousel to max 4 currently active scheduled banners ordered by sort_order', function (): void {
    $wil = Wilayah::query()->create(['code' => 'WIL-1', 'name' => 'Wilayah 1', 'slug' => 'wilayah-1']);
    $fc = FamilyCare::query()->create(['wilayah_id' => $wil->id, 'code' => 'FC-1A', 'name' => 'Rayon 1A', 'slug' => 'rayon-1a']);

    $member = User::factory()->create(['wilayah_id' => $wil->id, 'family_care_id' => $fc->id]);
    $member->assignRole(AppRole::MemberFc->value);

    // Inactive banner (excluded)
    HomeBanner::query()->create([
        'title' => 'Nonaktif',
        'image_path' => 'banners/inactive.jpg',
        'sort_order' => 0,
        'is_active' => false,
    ]);

    // Future scheduled banner (excluded)
    HomeBanner::query()->create([
        'title' => 'Masa Depan',
        'image_path' => 'banners/future.jpg',
        'sort_order' => 0,
        'is_active' => true,
        'starts_at' => now()->addDay(),
    ]);

    // Expired banner (excluded)
    HomeBanner::query()->create([
        'title' => 'Kedaluwarsa',
        'image_path' => 'banners/expired.jpg',
        'sort_order' => 0,
        'is_active' => true,
        'ends_at' => now()->subMinute(),
    ]);

    // 5 valid active banners -> only top 4 shown in sort_order
    foreach ([5, 2, 1, 4, 3] as $order) {
        HomeBanner::query()->create([
            'title' => "Banner {$order}",
            'image_path' => "banners/b{$order}.jpg",
            'sort_order' => $order,
            'is_active' => true,
        ]);
    }

    $this->actingAs($member)
        ->get(route('events.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Events/Index')
            ->has('banners', 4)
            ->where('banners.0.title', 'Banner 1')
            ->where('banners.1.title', 'Banner 2')
            ->where('banners.2.title', 'Banner 3')
            ->where('banners.3.title', 'Banner 4')
        );
});
