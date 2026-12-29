<?php

declare(strict_types=1);

namespace App\Http\Controllers\Public;

use App\Enums\EventStatus;
use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\HomeBanner;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageController extends Controller
{
    public function __invoke(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        if ($user !== null) {
            $user->loadMissing('roles');

            return redirect()->route($user->defaultHomeRouteName());
        }

        // 1. Active & scheduled Home Banners (max 4), sanitized for unauthenticated visitors
        $banners = HomeBanner::query()
            ->activeNow()
            ->limit(4)
            ->get()
            ->map(fn (HomeBanner $banner): array => [
                'id' => $banner->id,
                'title' => $banner->title,
                'image_url' => $banner->imageUrl(),
                'link_url' => $this->sanitizePublicBannerLink($banner->link_url),
            ])
            ->values()
            ->all();

        // 2. Public-safe FC Events shelf (max 8): upcoming Published first, then recent past Published/Done.
        // Strictly ANSI SQL across MySQL 8.4 and SQLite test DBs; never includes Draft or InternalMeeting.
        $now = now();

        $upcomingEvents = Event::query()
            ->with(['eventType', 'familyCare.wilayah'])
            ->where('status', EventStatus::Published->value)
            ->where('scheduled_at', '>=', $now)
            ->orderBy('scheduled_at')
            ->limit(8)
            ->get();

        $events = $upcomingEvents;
        $remaining = 8 - $upcomingEvents->count();

        if ($remaining > 0) {
            $upcomingIds = $upcomingEvents->pluck('id')->all();

            $recentEvents = Event::query()
                ->with(['eventType', 'familyCare.wilayah'])
                ->where(static function ($query) use ($now): void {
                    $query->where('status', EventStatus::Done->value)
                        ->orWhere(static function ($sub) use ($now): void {
                            $sub->where('status', EventStatus::Published->value)
                                ->where('scheduled_at', '<', $now);
                        });
                })
                ->when($upcomingIds !== [], static fn ($query) => $query->whereNotIn('id', $upcomingIds))
                ->orderByDesc('scheduled_at')
                ->limit($remaining)
                ->get();

            $events = $upcomingEvents->concat($recentEvents);
        }

        $publicEvents = $events
            ->map(static fn (Event $event): array => [
                'id' => $event->id,
                'title' => $event->title,
                'status' => $event->status->value,
                'status_label' => $event->status->label(),
                'event_type_name' => $event->eventTypeName(),
                'scheduled_at' => $event->scheduled_at->toIso8601String(),
                'event_date_formatted' => $event->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                'poster_url' => $event->posterUrl(),
                'family_care_name' => $event->familyCare?->name ?? 'Rayon FC',
                'family_care_code' => $event->familyCare?->code ?? 'FC',
                'wilayah_name' => $event->familyCare?->wilayah?->name,
                'color_token' => $event->familyCare?->color_token ?? 'violet',
            ])
            ->values()
            ->all();

        $rawApkUrl = config('app.android_apk_url');
        $androidApkUrl = is_string($rawApkUrl) && trim($rawApkUrl) !== '' ? trim($rawApkUrl) : null;

        View::share('ogMeta', [
            'title' => 'History Maker Super App — Komunitas Pemuda Kristen Semarang',
            'description' => 'History Maker adalah komunitas pemuda Kristen se-Kota Semarang yang hadir untuk menjadi rumah yang menjangkau generasi.',
            'image' => url('/img/logoHM.png'),
            'url' => route('home'),
        ]);

        return Inertia::render('Landing/Index', [
            'banners' => $banners,
            'publicEvents' => $publicEvents,
            'androidApkUrl' => $androidApkUrl,
        ]);
    }

    private function sanitizePublicBannerLink(?string $linkUrl): ?string
    {
        if ($linkUrl === null) {
            return null;
        }

        $trimmed = trim($linkUrl);
        if ($trimmed === '') {
            return null;
        }

        if (preg_match('#^https?://#i', $trimmed) === 1) {
            return $trimmed;
        }

        $path = parse_url($trimmed, PHP_URL_PATH);
        if (! is_string($path)) {
            return null;
        }

        if (
            $path === '/feedback'
            || str_starts_with($path, '/feedback/')
            || $path === '/login'
        ) {
            return $trimmed;
        }

        return null;
    }
}
