<?php

declare(strict_types=1);

namespace App\Http\Controllers\Lead;

use App\Http\Controllers\Controller;
use App\Models\FamilyCare;
use App\Services\FamilyCare\CalendarFeedService;
use App\Services\FamilyCare\LeadFcAnalyticsService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class LeadDashboardController extends Controller
{
    public function __invoke(
        Request $request,
        CalendarFeedService $calendarService,
        LeadFcAnalyticsService $analyticsService
    ): Response {
        $actor = $request->user();
        abort_unless(
            $actor !== null && ($actor->isHeadDepartFc() || $actor->canManageOwnWilayah() || $actor->canManageOwnRayon()),
            403
        );

        $isHead = $actor->isHeadDepartFc();
        $isWilayahLeader = $actor->canManageOwnWilayah();
        $canSwitch = $isHead || $isWilayahLeader;

        $availableRayons = $isHead
            ? FamilyCare::query()->with('wilayah')->orderByDesc('is_active')->orderBy('code')->get()
            : ($isWilayahLeader
                ? FamilyCare::query()->with('wilayah')->forWilayah((string) $actor->wilayah_id)->orderByDesc('is_active')->orderBy('code')->get()
                : FamilyCare::query()->with('wilayah')->where('id', $actor->family_care_id)->get());

        $requestedFcId = (string) $request->query('fc_id', '');
        if ($canSwitch && $requestedFcId !== '' && Str::isUuid($requestedFcId)) {
            $selectedRayon = $availableRayons->firstWhere('id', $requestedFcId)
                ?? $availableRayons->first();
        } elseif ($actor->family_care_id !== null) {
            $selectedRayon = $availableRayons->firstWhere('id', $actor->family_care_id)
                ?? $availableRayons->first();
        } else {
            $selectedRayon = $availableRayons->first();
        }

        abort_if($selectedRayon === null, 404, 'Belum ada Rayon FC yang terdaftar.');

        $calendarMonth = (string) $request->query('calendar_month', now()->format('Y-m'));
        $chartMonth = (string) $request->query('chart_month', now()->format('Y-m'));
        $showParticipantBirthdays = $request->boolean('show_participant_birthdays', false);

        $canOpenOwnEvents = $actor->canManageOwnRayon() && $actor->family_care_id === $selectedRayon->id;

        $calendarEvents = [
            ...$calendarService->getEventsForMonth(
                yearMonth: $calendarMonth,
                familyCareId: $selectedRayon->id,
                wilayahId: null,
                includeDrafts: true,
                includeEventLink: $canOpenOwnEvents
            ),
            ...$calendarService->getBirthdaysForMonth(
                rayon: $selectedRayon,
                yearMonth: $calendarMonth,
                includeParticipants: $showParticipantBirthdays
            ),
        ];

        $analytics = $analyticsService->getDashboardData($selectedRayon, $chartMonth);

        return Inertia::render('Lead/Dashboard', [
            'selectedFamilyCare' => [
                'id' => $selectedRayon->id,
                'code' => $selectedRayon->code,
                'name' => $selectedRayon->name,
                'region' => $selectedRayon->region,
                'wilayah_name' => $selectedRayon->wilayah?->name,
                'color_token' => $selectedRayon->color_token,
                'regular_schedule' => $selectedRayon->regular_schedule,
            ],
            'canSwitchFamilyCare' => $canSwitch,
            'switchMode' => $isHead ? 'head' : ($isWilayahLeader ? 'wilayah' : 'none'),
            'familyCareOptions' => $canSwitch
                ? $availableRayons->map(static fn (FamilyCare $fc): array => [
                    'id' => $fc->id,
                    'code' => $fc->code,
                    'name' => $fc->name,
                    'wilayah_name' => $fc->wilayah?->name,
                    'is_active' => $fc->is_active,
                ])->values()->all()
                : [],
            'calendarMonth' => $calendarService->parseMonth($calendarMonth)->format('Y-m'),
            'calendarEvents' => $calendarEvents,
            'showParticipantBirthdays' => $showParticipantBirthdays,
            'chartMonth' => $calendarService->parseMonth($chartMonth)->format('Y-m'),
            'kpis' => $analytics['kpis'],
            'attendanceSeries' => $analytics['attendanceSeries'],
        ]);
    }
}
