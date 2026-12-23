<?php

declare(strict_types=1);

namespace App\Http\Controllers\Head;

use App\Http\Controllers\Controller;
use App\Services\FamilyCare\CalendarFeedService;
use App\Services\FamilyCare\HeadFcAnalyticsService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class HeadDashboardController extends Controller
{
    public function __invoke(
        Request $request,
        CalendarFeedService $calendarService,
        HeadFcAnalyticsService $analyticsService
    ): Response {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->isHeadDepartFc(), 403);

        $calendarMonth = (string) $request->query('calendar_month', now()->format('Y-m'));
        $calendarWilayahParam = (string) $request->query('calendar_wilayah_id', 'all');
        $calendarWilayahId = $calendarWilayahParam !== 'all' && Str::isUuid($calendarWilayahParam)
            ? $calendarWilayahParam
            : null;

        $monthlyFilter = (string) $request->query('month', now()->format('Y-m'));
        $yearlyFilterYear = (int) $request->query('year', (int) now()->format('Y'));
        if ($yearlyFilterYear < 2020 || $yearlyFilterYear > 2050) {
            $yearlyFilterYear = (int) now()->format('Y');
        }

        $yearlyWilayahParam = (string) $request->query('yearly_wilayah_id', '');
        $yearlyWilayahId = Str::isUuid($yearlyWilayahParam) ? $yearlyWilayahParam : null;

        $calendarEvents = $calendarService->getEventsForMonth(
            yearMonth: $calendarMonth,
            familyCareId: null,
            wilayahId: $calendarWilayahId,
            includeDrafts: false,
            includeEventLink: false
        );

        $analytics = $analyticsService->getAnalytics(
            monthlyFilter: $monthlyFilter,
            yearlyFilterYear: $yearlyFilterYear,
            yearlyWilayahId: $yearlyWilayahId
        );

        return Inertia::render('Head/Dashboard', [
            'calendarMonth' => $calendarService->parseMonth($calendarMonth)->format('Y-m'),
            'calendarWilayahId' => $calendarWilayahId ?? 'all',
            'calendarEvents' => $calendarEvents,
            'monthlyFilter' => $calendarService->parseMonth($monthlyFilter)->format('Y-m'),
            'yearlyFilterYear' => $yearlyFilterYear,
            'yearlySelectedWilayahId' => $analytics['yearlySelectedWilayahId'],
            'kpis' => $analytics['kpis'],
            'wilayahs' => $analytics['wilayahs'],
            'eligibleWilayahLeaders' => $analytics['eligibleWilayahLeaders'],
            'membersPerWilayahSeries' => $analytics['membersPerWilayahSeries'],
            'meetsPerWilayahMonthlySeries' => $analytics['meetsPerWilayahMonthlySeries'],
            'yearlyMeetsSeries' => $analytics['yearlyMeetsSeries'],
            'memberGrowthPerWilayahSeries' => $analytics['memberGrowthPerWilayahSeries'],
            'top5Wilayahs' => $analytics['top5Wilayahs'],
        ]);
    }
}
