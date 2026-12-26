<?php

declare(strict_types=1);

namespace App\Http\Controllers\Wilayah;

use App\Http\Controllers\Controller;
use App\Models\Wilayah;
use App\Services\FamilyCare\CalendarFeedService;
use App\Services\FamilyCare\WilayahAnalyticsService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class WilayahDashboardController extends Controller
{
    public function __invoke(
        Request $request,
        CalendarFeedService $calendarService,
        WilayahAnalyticsService $analyticsService
    ): Response {
        $actor = $request->user();
        abort_unless(
            $actor !== null && ($actor->isHeadDepartFc() || $actor->canManageOwnWilayah()),
            403
        );

        $isHead = $actor->isHeadDepartFc();

        $availableWilayahs = $isHead
            ? Wilayah::query()->orderByDesc('is_active')->orderBy('code')->get()
            : Wilayah::query()->where('id', $actor->wilayah_id)->get();

        $requestedWilayahId = (string) $request->query('wilayah_id', '');
        if ($isHead && $requestedWilayahId !== '' && Str::isUuid($requestedWilayahId)) {
            $selectedWilayah = $availableWilayahs->firstWhere('id', $requestedWilayahId)
                ?? $availableWilayahs->first();
        } else {
            $selectedWilayah = $availableWilayahs->firstWhere('id', $actor->wilayah_id)
                ?? $availableWilayahs->first();
        }

        abort_if($selectedWilayah === null, 404, 'Belum ada Wilayah FC yang terdaftar.');

        $monthlyFilter = (string) $request->query('month', now()->format('Y-m'));
        $yearlyFilterYear = (int) $request->query('year', (int) now()->format('Y'));
        if ($yearlyFilterYear < 2020 || $yearlyFilterYear > 2050) {
            $yearlyFilterYear = (int) now()->format('Y');
        }

        $yearlyRayonParam = (string) $request->query('yearly_rayon_id', '');
        $yearlyRayonId = Str::isUuid($yearlyRayonParam) ? $yearlyRayonParam : null;

        $analytics = $analyticsService->getAnalytics(
            wilayah: $selectedWilayah,
            monthlyFilter: $monthlyFilter,
            yearlyFilterYear: $yearlyFilterYear,
            yearlyRayonId: $yearlyRayonId
        );

        return Inertia::render('Wilayah/Dashboard', [
            'selectedWilayah' => [
                'id' => $selectedWilayah->id,
                'code' => $selectedWilayah->code,
                'name' => $selectedWilayah->name,
                'region' => $selectedWilayah->region,
                'color_token' => $selectedWilayah->color_token,
            ],
            'canSwitchWilayah' => $isHead,
            'wilayahOptions' => $isHead
                ? $availableWilayahs->map(static fn (Wilayah $w): array => [
                    'id' => $w->id,
                    'code' => $w->code,
                    'name' => $w->name,
                    'is_active' => $w->is_active,
                ])->values()->all()
                : [],
            'monthlyFilter' => $calendarService->parseMonth($monthlyFilter)->format('Y-m'),
            'yearlyFilterYear' => $yearlyFilterYear,
            'yearlySelectedRayonId' => $analytics['yearlySelectedRayonId'],
            'kpis' => $analytics['kpis'],
            'rayons' => $analytics['rayons'],
            'candidateLeaders' => $analytics['candidateLeaders'],
            'membersPerRayonSeries' => $analytics['membersPerRayonSeries'],
            'meetsPerRayonMonthlySeries' => $analytics['meetsPerRayonMonthlySeries'],
            'yearlyMeetsSeries' => $analytics['yearlyMeetsSeries'],
            'memberGrowthPerRayonSeries' => $analytics['memberGrowthPerRayonSeries'],
            'top5Rayons' => $analytics['top5Rayons'],
        ]);
    }
}
