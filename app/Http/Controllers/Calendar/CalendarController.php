<?php

declare(strict_types=1);

namespace App\Http\Controllers\Calendar;

use App\Http\Controllers\Controller;
use App\Models\FamilyCare;
use App\Models\Wilayah;
use App\Services\FamilyCare\CalendarFeedService;
use App\Services\FamilyCare\InternalMeetingAudienceService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CalendarController extends Controller
{
    public function __invoke(
        Request $request,
        CalendarFeedService $calendarService,
        InternalMeetingAudienceService $internalMeetingService
    ): Response {
        $user = $request->user();
        abort_unless($user !== null, 403);
        $user->loadMissing(['roles', 'wilayah', 'familyCare']);

        abort_unless(
            $user->isHeadDepartFc() || $user->canManageOwnWilayah() || $user->canManageOwnRayon(),
            403
        );

        $isHead = $user->isHeadDepartFc();
        $isWilayahLeader = ! $isHead && $user->canManageOwnWilayah();
        $managedFamilyCareId = $user->canManageOwnRayon() ? (string) $user->family_care_id : null;

        $viewerScope = $isHead ? 'head' : ($isWilayahLeader ? 'wilayah' : 'rayon');

        $wilayahOptions = $isHead
            ? Wilayah::query()->orderByDesc('is_active')->orderBy('code')->get()
            : collect();

        $requestedWilayahParam = (string) $request->query('wilayah_id', 'all');
        $selectedWilayahId = null;
        if ($isHead && $requestedWilayahParam !== 'all' && Str::isUuid($requestedWilayahParam)) {
            if ($wilayahOptions->firstWhere('id', $requestedWilayahParam) !== null) {
                $selectedWilayahId = $requestedWilayahParam;
            }
        } elseif ($isWilayahLeader) {
            $selectedWilayahId = (string) $user->wilayah_id;
        }

        $rayonQuery = FamilyCare::query()
            ->with('wilayah')
            ->orderByDesc('is_active')
            ->orderBy('code');

        if ($selectedWilayahId !== null) {
            $rayonQuery->forWilayah($selectedWilayahId);
        }

        $availableRayons = ($isHead || $isWilayahLeader) ? $rayonQuery->get() : collect();

        $selectedRayon = null;
        if ($isHead || $isWilayahLeader) {
            $requestedRayonParam = (string) $request->query('family_care_id', 'all');
            if ($requestedRayonParam !== 'all' && Str::isUuid($requestedRayonParam)) {
                $selectedRayon = $availableRayons->firstWhere('id', $requestedRayonParam);
            }
        } else {
            $selectedRayon = FamilyCare::query()
                ->with('wilayah')
                ->findOrFail((string) $user->family_care_id);
            $selectedWilayahId = $selectedRayon->wilayah_id;
        }

        $calendarMonthParam = (string) $request->query('calendar_month', now()->format('Y-m'));
        $calendarMonth = $calendarService->parseMonth($calendarMonthParam)->format('Y-m');
        $showParticipantBirthdays = $request->boolean('show_participant_birthdays', false);
        $canShowBirthdays = $selectedRayon !== null;

        $calendarEvents = $calendarService->getEventsForMonth(
            yearMonth: $calendarMonth,
            familyCareId: $selectedRayon?->id,
            wilayahId: $selectedRayon === null ? $selectedWilayahId : null,
            includeDrafts: false,
            includeEventLink: true,
            includeDraftsForFamilyCareId: $managedFamilyCareId
        );

        if ($selectedRayon !== null) {
            $calendarEvents = [
                ...$calendarEvents,
                ...$calendarService->getBirthdaysForMonth(
                    rayon: $selectedRayon,
                    yearMonth: $calendarMonth,
                    includeParticipants: $showParticipantBirthdays
                ),
            ];
        }

        $calendarEvents = [
            ...$calendarEvents,
            ...$calendarService->getInternalMeetingsForMonth(
                yearMonth: $calendarMonth,
                viewer: $user,
                audienceService: $internalMeetingService,
                wilayahId: $isHead ? $selectedWilayahId : null
            ),
        ];

        $selectedWilayahModel = $selectedWilayahId !== null
            ? ($wilayahOptions->firstWhere('id', $selectedWilayahId) ?? Wilayah::query()->find($selectedWilayahId))
            : null;

        $contextLabel = match ($viewerScope) {
            'head' => $selectedRayon?->name ?? $selectedWilayahModel?->name ?? 'Head Depart FC',
            'wilayah' => $selectedRayon?->name ?? $selectedWilayahModel?->name ?? 'Wilayah FC',
            default => $selectedRayon?->name ?? 'Rayon FC',
        };

        return Inertia::render('Calendar/Index', [
            'viewerScope' => $viewerScope,
            'contextLabel' => $contextLabel,
            'calendarMonth' => $calendarMonth,
            'calendarEvents' => $calendarEvents,
            'canShowBirthdays' => $canShowBirthdays,
            'showParticipantBirthdays' => $showParticipantBirthdays,
            'wilayahOptions' => $wilayahOptions->map(static fn (Wilayah $w): array => [
                'id' => $w->id,
                'code' => $w->code,
                'name' => $w->name,
                'region' => $w->region,
            ])->values()->all(),
            'rayonOptions' => $availableRayons->map(static fn (FamilyCare $fc): array => [
                'id' => $fc->id,
                'wilayah_id' => $fc->wilayah_id,
                'code' => $fc->code,
                'name' => $fc->name,
                'wilayah_name' => $fc->wilayah?->name,
            ])->values()->all(),
            'selectedWilayahId' => $selectedWilayahId ?? 'all',
            'selectedFamilyCareId' => $selectedRayon?->id ?? 'all',
        ]);
    }
}
