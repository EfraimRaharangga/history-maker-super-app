<?php

declare(strict_types=1);

namespace App\Http\Controllers\Attendance;

use App\Enums\AttendanceStatus;
use App\Enums\EventStatus;
use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Services\FamilyCare\ShepherdRadarService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceAnalyticsController extends Controller
{
    public function __invoke(Request $request, ShepherdRadarService $radarService): Response
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);

        $fcId = (string) $actor->family_care_id;
        $fc = FamilyCare::query()->findOrFail($fcId);

        $period = (string) $request->query('period', '90d');
        if (! in_array($period, ['30d', '90d', '180d', 'all'], true)) {
            $period = '90d';
        }

        $eventTypeParam = (string) $request->query('event_type_id', 'all');
        $eventTypeId = $eventTypeParam !== 'all' && Str::isUuid($eventTypeParam)
            ? $eventTypeParam
            : null;

        // Events ready for live attendance check-in (Published) — displayed BEFORE the first chart
        $readyEvents = Event::query()
            ->forFamilyCare($fcId)
            ->where('status', EventStatus::Published->value)
            ->with('eventType')
            ->withCount([
                'attendances as present_count' => static fn ($q) => $q->where('status', AttendanceStatus::Present->value),
            ])
            ->orderBy('scheduled_at')
            ->get()
            ->map(static fn (Event $ev): array => [
                'id' => $ev->id,
                'title' => $ev->title,
                'event_type_name' => $ev->eventTypeName(),
                'event_date_formatted' => $ev->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                'location' => $ev->location,
                'present_count' => (int) $ev->present_count,
                'attendance_url' => route('events.show', ['event' => $ev->id, 'tab' => 'attendance']),
            ])
            ->all();

        $analytics = $radarService->getAttendanceAnalytics($fcId, $period, $eventTypeId);

        $eventTypes = EventType::query()
            ->forFamilyCare($fcId)
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get()
            ->map(static fn (EventType $type): array => [
                'id' => $type->id,
                'name' => $type->name,
                'is_active' => $type->is_active,
            ])
            ->all();

        return Inertia::render('Attendance/Index', [
            'familyCareName' => $fc->name,
            'readyEvents' => $readyEvents,
            'kpis' => $analytics['kpis'],
            'chartSeries' => $analytics['chartSeries'],
            'shepherdRadar' => $analytics['shepherdRadar'],
            'matrixEvents' => $analytics['matrixEvents'],
            'matrixRows' => $analytics['matrixRows'],
            'eventTypes' => $eventTypes,
            'filters' => [
                'period' => $period,
                'event_type_id' => $eventTypeId ?? 'all',
            ],
        ]);
    }
}
