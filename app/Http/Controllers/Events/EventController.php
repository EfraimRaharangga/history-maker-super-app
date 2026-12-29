<?php

declare(strict_types=1);

namespace App\Http\Controllers\Events;

use App\Actions\Events\GenerateEventPinAction;
use App\Actions\Media\CompressEventImageAction;
use App\Enums\AppRole;
use App\Enums\AttendanceStatus;
use App\Enums\EventRsvpResponse;
use App\Enums\EventStatus;
use App\Enums\MembershipChangeReason;
use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventAttendance;
use App\Models\EventPhoto;
use App\Models\EventRsvp;
use App\Models\EventType;
use App\Models\FamilyCare;
use App\Models\FamilyCareMembershipHistory;
use App\Models\Feedback;
use App\Models\HomeBanner;
use App\Models\InternalMeeting;
use App\Models\User;
use App\Models\Wilayah;
use App\Services\FamilyCare\CalendarFeedService;
use App\Services\FamilyCare\InternalMeetingAudienceService;
use App\Support\MemberCodeGenerator;
use App\Support\PhoneNormalizer;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    private function ensureSameFamilyCare(Request $request, Event $event): void
    {
        $user = $request->user();
        abort_unless($user !== null && $user->family_care_id === $event->family_care_id, 404);
    }

    private function ensureCanViewEvent(Request $request, Event $event): void
    {
        $user = $request->user();
        abort_unless($user !== null, 403);

        if ($user->isHeadDepartFc()) {
            return;
        }

        if ($user->canManageOwnWilayah()) {
            $event->loadMissing('familyCare');
            abort_unless($event->familyCare?->wilayah_id === $user->wilayah_id, 404);

            return;
        }

        abort_unless($user->family_care_id === $event->family_care_id, 404);
    }

    private function ensureNotDone(Event $event): void
    {
        abort_if(
            $event->isDone(),
            403,
            'Acara yang sudah berstatus Done bersifat permanen dan tidak dapat diubah lagi.'
        );
    }

    /**
     * Mobile-first Home shelf layout (`/home`).
     */
    public function home(
        Request $request,
        CalendarFeedService $calendarService,
        InternalMeetingAudienceService $internalMeetingService
    ): Response {
        $user = $request->user();
        abort_unless($user !== null && $user->canAccessEvents(), 403);
        $user->loadMissing(['roles', 'wilayah', 'familyCare.wilayah']);

        $isHead = $user->isHeadDepartFc();
        $isWilayahLeader = ! $isHead && $user->canManageOwnWilayah();
        $canManageEvents = $user->canManageOwnRayon();
        $managedFamilyCareId = $canManageEvents ? (string) $user->family_care_id : null;
        $canViewInternalMeetings = $internalMeetingService->canAccessInternalMeetings($user);
        $canCreateInternalMeetings = $user->isHeadDepartFc() || $user->canManageOwnWilayah();
        $showHomeCalendar = $isHead;

        $viewerScope = $isHead
            ? 'head'
            : ($isWilayahLeader
                ? 'wilayah'
                : ($canManageEvents ? 'rayon' : 'member'));

        $wilayahId = $isWilayahLeader ? (string) $user->wilayah_id : null;
        $rayonId = ($viewerScope === 'rayon' || $viewerScope === 'member')
            ? (string) $user->family_care_id
            : null;

        // 1. Active Home Banners (max 4, scheduled window)
        $banners = HomeBanner::query()
            ->activeNow()
            ->limit(4)
            ->get()
            ->map(static fn (HomeBanner $b): array => [
                'id' => $b->id,
                'title' => $b->title,
                'image_url' => $b->imageUrl(),
                'link_url' => $b->link_url,
            ])
            ->values()
            ->all();

        $mapEvent = $this->eventSummaryMapper($managedFamilyCareId);

        // 2. Base scoped events query
        $scopedEventsBase = Event::query()
            ->with([
                'eventType',
                'familyCare.wilayah',
                'photos' => static fn ($q) => $q->orderBy('sort_order')->limit(1),
            ])
            ->withCount([
                'attendances as present_count' => static fn ($q) => $q->where('status', AttendanceStatus::Present->value),
                'photos',
                'feedbacks',
            ]);

        if ($rayonId !== null) {
            $scopedEventsBase->forFamilyCare($rayonId);
        } elseif ($wilayahId !== null) {
            $scopedEventsBase->whereHas('familyCare', static fn ($q) => $q->where('wilayah_id', $wilayahId));
        }

        // 3. Shelf: Acara Published (closest upcoming first, max 8)
        $publishedEvents = (clone $scopedEventsBase)
            ->where('status', EventStatus::Published->value)
            ->orderByRaw('CASE WHEN scheduled_at >= ? THEN 0 ELSE 1 END ASC', [now()->toDateTimeString()])
            ->orderBy('scheduled_at')
            ->limit(8)
            ->get()
            ->map($mapEvent)
            ->values()
            ->all();

        // 4. Shelf: Acara Done (latest first, max 8)
        $doneEvents = (clone $scopedEventsBase)
            ->where('status', EventStatus::Done->value)
            ->orderByDesc('scheduled_at')
            ->limit(8)
            ->get()
            ->map($mapEvent)
            ->values()
            ->all();

        // 5. Shelf: Meet Internal Published upcoming (1 shelf, hidden for Member FC)
        $publishedInternalMeetings = [];
        if ($canViewInternalMeetings) {
            $publishedInternalMeetings = $internalMeetingService
                ->visibleMeetingsQuery($user)
                ->with('wilayah')
                ->withCount([
                    'attendances as present_count' => static fn ($q) => $q->where('status', AttendanceStatus::Present->value),
                ])
                ->where('status', EventStatus::Published->value)
                ->where('scheduled_at', '>=', now()->startOfDay())
                ->orderBy('scheduled_at')
                ->limit(8)
                ->get()
                ->map(static fn (InternalMeeting $meeting): array => [
                    'id' => $meeting->id,
                    'title' => $meeting->title,
                    'scope' => $meeting->scope->value,
                    'scope_label' => $meeting->scope->shortLabel(),
                    'scope_description' => $meeting->scope->label(),
                    'wilayah_name' => $meeting->wilayah?->name,
                    'status' => $meeting->status->value,
                    'status_label' => $meeting->status->label(),
                    'meeting_mode' => $meeting->meeting_mode->value,
                    'meeting_mode_label' => $meeting->meeting_mode->label(),
                    'is_locked' => $meeting->isDone(),
                    'scheduled_at' => $meeting->scheduled_at->toIso8601String(),
                    'event_date_formatted' => $meeting->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                    'location_or_link' => $meeting->location_or_link,
                    'agenda_notes' => $meeting->agenda_notes,
                    'present_count' => (int) $meeting->present_count,
                    'can_manage' => $meeting->canBeManagedBy($user),
                ])
                ->values()
                ->all();
        }

        // 6. Compact Draft Strip (strict RBAC: Rayon Leader -> own Rayon events; Wilayah Leader -> own Wilayah InternalMeeting; Head -> Head InternalMeetings + own Rayon if multi-role)
        $draftItems = [];

        if ($canManageEvents && $managedFamilyCareId !== null) {
            $eventDrafts = Event::query()
                ->forFamilyCare($managedFamilyCareId)
                ->where('status', EventStatus::Draft->value)
                ->with(['eventType', 'familyCare'])
                ->orderBy('scheduled_at')
                ->get();

            foreach ($eventDrafts as $ev) {
                $draftItems[] = [
                    'id' => $ev->id,
                    'kind' => 'event',
                    'title' => $ev->title,
                    'meta_label' => $ev->eventTypeName(),
                    'scheduled_at' => $ev->scheduled_at->toIso8601String(),
                    'date_formatted' => $ev->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                    'detail_url' => route('events.show', $ev->id),
                    'publish_url' => route('events.status.update', $ev->id),
                ];
            }
        }

        if ($canCreateInternalMeetings) {
            $meetingDraftsQuery = InternalMeeting::query()
                ->where('status', EventStatus::Draft->value)
                ->with('wilayah')
                ->orderBy('scheduled_at');

            $meetingDrafts = $meetingDraftsQuery->get()
                ->filter(static fn (InternalMeeting $m): bool => $m->canBeManagedBy($user));

            foreach ($meetingDrafts as $m) {
                $draftItems[] = [
                    'id' => $m->id,
                    'kind' => 'internal_meeting',
                    'title' => $m->title,
                    'meta_label' => 'Meet Internal · '.$m->scope->shortLabel(),
                    'scheduled_at' => $m->scheduled_at->toIso8601String(),
                    'date_formatted' => $m->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                    'detail_url' => route('internal-meetings.show', $m->id),
                    'publish_url' => route('internal-meetings.status', $m->id),
                ];
            }
        }

        usort($draftItems, static fn (array $a, array $b): int => strcmp($a['scheduled_at'], $b['scheduled_at']));

        // 7. Inline EditorialCalendar strictly for Head Depart FC
        $wilayahOptions = collect();
        $availableRayons = collect();
        $selectedWilayahId = null;
        $selectedRayon = null;
        $calendarMonth = now()->format('Y-m');
        $showParticipantBirthdays = false;
        $canShowBirthdays = false;
        $calendarEvents = [];

        if ($showHomeCalendar) {
            $wilayahOptions = Wilayah::query()->orderByDesc('is_active')->orderBy('code')->get();
            $requestedWilayahParam = (string) $request->query('wilayah_id', 'all');
            if ($requestedWilayahParam !== 'all' && Str::isUuid($requestedWilayahParam)) {
                if ($wilayahOptions->firstWhere('id', $requestedWilayahParam) !== null) {
                    $selectedWilayahId = $requestedWilayahParam;
                }
            }

            $rayonQuery = FamilyCare::query()
                ->with('wilayah')
                ->orderByDesc('is_active')
                ->orderBy('code');
            if ($selectedWilayahId !== null) {
                $rayonQuery->forWilayah($selectedWilayahId);
            }
            $availableRayons = $rayonQuery->get();

            $requestedRayonParam = (string) $request->query('family_care_id', 'all');
            if ($requestedRayonParam !== 'all' && Str::isUuid($requestedRayonParam)) {
                $selectedRayon = $availableRayons->firstWhere('id', $requestedRayonParam);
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
                    wilayahId: $selectedWilayahId
                ),
            ];
        }

        // 8. Creation context metadata (pages live at /events/create and /internal-meetings/create)
        $managedFamilyCare = $managedFamilyCareId !== null
            ? FamilyCare::query()->find($managedFamilyCareId)
            : null;

        $contextLabel = match ($viewerScope) {
            'head' => 'Seluruh Wilayah & Rayon',
            'wilayah' => $user->wilayah?->name ?? 'Wilayah FC',
            default => $user->familyCare?->name ?? 'Rayon FC',
        };

        return Inertia::render('Home/Index', [
            'viewerScope' => $viewerScope,
            'roleLabel' => $user->fcTierRole()->label(),
            'contextLabel' => $contextLabel,
            'banners' => $banners,
            'draftItems' => $draftItems,
            'publishedEvents' => $publishedEvents,
            'publishedInternalMeetings' => $publishedInternalMeetings,
            'doneEvents' => $doneEvents,
            'showHomeCalendar' => $showHomeCalendar,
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
            'canManageEvents' => $canManageEvents,
            'managedFamilyCareName' => $managedFamilyCare?->name,
            'canViewInternalMeetings' => $canViewInternalMeetings,
            'canCreateInternalMeetings' => $canCreateInternalMeetings,
        ]);
    }

    /**
     * Dedicated mobile-first Acara FC listing & archive (`/events`).
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user !== null && $user->canAccessEvents(), 403);
        $user->loadMissing(['roles', 'wilayah', 'familyCare']);

        $isHead = $user->isHeadDepartFc();
        $isWilayahLeader = ! $isHead && $user->canManageOwnWilayah();
        $canManageEvents = $user->canManageOwnRayon();
        $managedFamilyCareId = $canManageEvents ? (string) $user->family_care_id : null;

        $viewerScope = $isHead
            ? 'head'
            : ($isWilayahLeader
                ? 'wilayah'
                : ($canManageEvents ? 'rayon' : 'member'));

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

        $availableRayons = ($isHead || $isWilayahLeader)
            ? $rayonQuery->get()
            : collect();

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

        $eventTypeFilter = (string) $request->query('event_type_id', 'all');
        $eventTypeNameFilter = trim((string) $request->query('event_type_name', 'all'));
        $searchFilter = trim((string) $request->query('search', ''));

        $requestedTab = (string) $request->query('tab', 'published');
        if ($requestedTab === 'upcoming') {
            $requestedTab = 'published';
        }
        $allowedTabs = ['published', 'done'];
        if ($canManageEvents) {
            $allowedTabs[] = 'draft';
        }
        $activeTab = in_array($requestedTab, $allowedTabs, true) ? $requestedTab : 'published';

        $baseQuery = Event::query()
            ->with([
                'eventType',
                'familyCare.wilayah',
                'photos' => static fn ($q) => $q->orderBy('sort_order')->limit(1),
            ])
            ->withCount([
                'attendances as present_count' => static fn ($q) => $q->where('status', AttendanceStatus::Present->value),
                'photos',
                'feedbacks',
            ]);

        if ($selectedRayon !== null) {
            $baseQuery->forFamilyCare($selectedRayon->id);
        } elseif ($selectedWilayahId !== null) {
            $baseQuery->whereHas('familyCare', static fn ($q) => $q->where('wilayah_id', $selectedWilayahId));
        }

        if ($selectedRayon !== null && $eventTypeFilter !== 'all' && Str::isUuid($eventTypeFilter)) {
            $baseQuery->where('event_type_id', $eventTypeFilter);
        } elseif ($selectedRayon === null && $eventTypeNameFilter !== 'all' && $eventTypeNameFilter !== '') {
            $baseQuery->whereHas('eventType', static fn ($q) => $q->where('name', $eventTypeNameFilter));
        }

        if ($searchFilter !== '') {
            $baseQuery->where(static function ($q) use ($searchFilter): void {
                $q->where('title', 'like', "%{$searchFilter}%")
                    ->orWhere('location', 'like', "%{$searchFilter}%")
                    ->orWhere('description', 'like', "%{$searchFilter}%")
                    ->orWhere('devotion_title', 'like', "%{$searchFilter}%")
                    ->orWhereHas('familyCare', static fn ($fq) => $fq->where('name', 'like', "%{$searchFilter}%"));
            });
        }

        $publishedCount = (clone $baseQuery)->where('status', EventStatus::Published->value)->count();
        $doneCount = (clone $baseQuery)->where('status', EventStatus::Done->value)->count();
        $draftCount = 0;

        if ($canManageEvents && $managedFamilyCareId !== null) {
            $draftCount = (clone $baseQuery)
                ->forFamilyCare($managedFamilyCareId)
                ->where('status', EventStatus::Draft->value)
                ->count();
        }

        $listQuery = clone $baseQuery;
        if ($activeTab === 'draft' && $managedFamilyCareId !== null) {
            $listQuery->forFamilyCare($managedFamilyCareId)
                ->where('status', EventStatus::Draft->value)
                ->orderBy('scheduled_at');
        } elseif ($activeTab === 'done') {
            $listQuery->where('status', EventStatus::Done->value)
                ->orderByDesc('scheduled_at');
        } else {
            $listQuery->where('status', EventStatus::Published->value)
                ->orderByRaw('CASE WHEN scheduled_at >= ? THEN 0 ELSE 1 END ASC', [now()->toDateTimeString()])
                ->orderBy('scheduled_at');
        }

        $paginator = $listQuery->paginate(25)->withQueryString();
        $pageItems = collect($paginator->items());
        $eventIds = $pageItems->pluck('id')->all();

        $myRsvps = $eventIds !== []
            ? EventRsvp::query()
                ->where('user_id', $user->id)
                ->whereIn('event_id', $eventIds)
                ->get()
                ->keyBy('event_id')
            : collect();

        $mapEvent = $this->eventSummaryMapper($managedFamilyCareId);
        $events = $pageItems->map(static function (Event $event) use ($mapEvent, $myRsvps): array {
            $mapped = $mapEvent($event);
            $mapped['my_rsvp_response'] = $myRsvps->get($event->id)?->response?->value;

            return $mapped;
        })->values()->all();

        $allEventTypes = $managedFamilyCareId !== null
            ? EventType::query()
                ->forFamilyCare($managedFamilyCareId)
                ->withCount('events')
                ->orderByDesc('is_active')
                ->orderBy('name')
                ->get()
                ->map(static fn (EventType $t): array => [
                    'id' => $t->id,
                    'name' => $t->name,
                    'is_active' => $t->is_active,
                    'events_count' => (int) $t->events_count,
                ])
                ->all()
            : [];

        if ($selectedRayon !== null) {
            $filterEventTypes = EventType::query()
                ->forFamilyCare($selectedRayon->id)
                ->orderByDesc('is_active')
                ->orderBy('name')
                ->get()
                ->map(static fn (EventType $t): array => [
                    'value' => $t->id,
                    'label' => $t->name,
                ])
                ->all();
        } else {
            $filterTypesQuery = EventType::query()->select('name')->distinct()->orderBy('name');
            if ($selectedWilayahId !== null) {
                $filterTypesQuery->whereHas('familyCare', static fn ($q) => $q->where('wilayah_id', $selectedWilayahId));
            }
            $filterEventTypes = $filterTypesQuery->get()
                ->map(static fn (EventType $t): array => [
                    'value' => $t->name,
                    'label' => $t->name,
                ])
                ->values()
                ->all();
        }

        $selectedWilayahModel = $selectedWilayahId !== null
            ? ($wilayahOptions->firstWhere('id', $selectedWilayahId) ?? Wilayah::query()->find($selectedWilayahId))
            : null;

        $contextLabel = match ($viewerScope) {
            'head' => $selectedRayon?->name ?? $selectedWilayahModel?->name ?? 'Seluruh Wilayah & Rayon',
            'wilayah' => $selectedRayon?->name ?? $selectedWilayahModel?->name ?? 'Wilayah FC',
            default => $selectedRayon?->name ?? 'Rayon FC',
        };

        return Inertia::render('Events/Index', [
            'viewerScope' => $viewerScope,
            'activeTab' => $activeTab,
            'tabCounts' => [
                'published' => $publishedCount,
                'draft' => $draftCount,
                'done' => $doneCount,
            ],
            'events' => $events,
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'prev_page_url' => $paginator->previousPageUrl(),
                'next_page_url' => $paginator->nextPageUrl(),
            ],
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
            'familyCareName' => $contextLabel,
            'allEventTypes' => $allEventTypes,
            'filterEventTypes' => $filterEventTypes,
            'filterMode' => $selectedRayon !== null ? 'id' : 'name',
            'canManageEvents' => $canManageEvents,
            'filters' => [
                'event_type_id' => $selectedRayon !== null ? $eventTypeFilter : 'all',
                'event_type_name' => $selectedRayon === null ? $eventTypeNameFilter : 'all',
                'search' => $searchFilter,
            ],
        ]);
    }

    /**
     * Full-screen YouTube Shorts "Add details"-style create form (`/events/create`).
     */
    public function create(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user !== null && $user->canManageOwnRayon(), 403);
        $fc = FamilyCare::query()->findOrFail((string) $user->family_care_id);

        $activeEventTypes = EventType::query()
            ->forFamilyCare($fc->id)
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(static fn (EventType $t): array => [
                'id' => $t->id,
                'name' => $t->name,
                'is_active' => $t->is_active,
            ])
            ->values()
            ->all();

        return Inertia::render('Events/Create', [
            'familyCareName' => $fc->name,
            'activeEventTypes' => $activeEventTypes,
        ]);
    }

    /**
     * @return \Closure(Event): array<string, mixed>
     */
    private function eventSummaryMapper(?string $managedFamilyCareId): \Closure
    {
        return static function (Event $event) use ($managedFamilyCareId): array {
            $canManageThis = $managedFamilyCareId !== null && $event->family_care_id === $managedFamilyCareId;
            $rawExcerpt = $event->description ?: $event->devotion_content;
            $firstPhoto = $event->photos->first();

            return [
                'id' => $event->id,
                'family_care_id' => $event->family_care_id,
                'family_care_code' => $event->familyCare?->code ?? 'FC',
                'family_care_name' => $event->familyCare?->name ?? 'Rayon FC',
                'wilayah_name' => $event->familyCare?->wilayah?->name,
                'color_token' => $event->familyCare?->color_token ?? 'violet',
                'title' => $event->title,
                'event_type_id' => $event->event_type_id,
                'event_type_name' => $event->eventTypeName(),
                'status' => $event->status->value,
                'status_label' => $event->status->label(),
                'scheduled_at' => $event->scheduled_at->toIso8601String(),
                'event_date_input' => $event->scheduled_at->format('Y-m-d\TH:i'),
                'event_date_formatted' => $event->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                'duration_minutes' => $event->duration_minutes,
                'location' => $event->location,
                'description' => $event->description,
                'excerpt' => $rawExcerpt ? Str::limit(trim(strip_tags($rawExcerpt)), 170) : null,
                'devotion_title' => $event->devotion_title,
                'devotion_verses' => array_values($event->devotion_verses ?? []),
                'devotion_content' => $event->devotion_content,
                'poster_url' => $event->posterUrl(),
                'highlight_preview_url' => $firstPhoto?->photoUrl(),
                'gdrive_archive_url' => $event->gdrive_archive_url,
                'present_count' => (int) $event->present_count,
                'photos_count' => (int) $event->photos_count,
                'feedbacks_count' => $canManageThis ? (int) $event->feedbacks_count : 0,
                'is_pin_active' => $canManageThis ? $event->isPinActive() : false,
                'feedback_pin' => $canManageThis ? $event->feedback_pin : null,
                'can_manage_event' => $canManageThis,
            ];
        };
    }

    public function store(
        Request $request,
        GenerateEventPinAction $pinAction,
        CompressEventImageAction $compressor
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);
        $fcId = (string) $actor->family_care_id;

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'event_type_id' => [
                'required',
                'uuid',
                Rule::exists('event_types', 'id')->where('family_care_id', $fcId),
            ],
            'status' => ['nullable', 'string', Rule::in([EventStatus::Draft->value, EventStatus::Published->value])],
            'scheduled_at' => ['required', 'date', 'after_or_equal:now'],
            'duration_minutes' => ['nullable', 'integer', 'min:15', 'max:720'],
            'location' => ['nullable', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:3000'],
            'gdrive_archive_url' => ['nullable', 'url:http,https', 'max:500'],
            'poster' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
        ], [
            'scheduled_at.after_or_equal' => 'Tanggal dan jam acara tidak boleh di masa lalu.',
            'gdrive_archive_url.url' => 'Tautan arsip harus berupa URL HTTP/HTTPS yang valid.',
        ]);

        $status = EventStatus::Draft;
        $pin = null;

        $posterPath = null;
        if ($request->hasFile('poster')) {
            $posterPath = $compressor->execute($request->file('poster'), $fcId, 'poster');
        }

        $event = Event::query()->create([
            'family_care_id' => $fcId,
            'event_type_id' => (string) $validated['event_type_id'],
            'title' => trim((string) $validated['title']),
            'status' => $status,
            'scheduled_at' => Carbon::parse((string) $validated['scheduled_at']),
            'duration_minutes' => (int) ($validated['duration_minutes'] ?? 90),
            'location' => ! empty($validated['location']) ? trim((string) $validated['location']) : 'Basecamp History Maker',
            'description' => ! empty($validated['description']) ? trim((string) $validated['description']) : null,
            'poster_path' => $posterPath,
            'gdrive_archive_url' => ! empty($validated['gdrive_archive_url']) ? trim((string) $validated['gdrive_archive_url']) : null,
            'feedback_pin' => $pin,
            'pin_expires_at' => $pin !== null ? now()->addHours(24) : null,
            'created_by' => $actor->id,
        ]);

        return redirect()
            ->route('events.show', ['event' => $event->id])
            ->with('status', "Acara \"{$event->title}\" berhasil dibuat.");
    }

    public function show(Request $request, Event $event): Response
    {
        $event->load(['eventType', 'photos', 'familyCare.wilayah']);
        $this->ensureCanViewEvent($request, $event);

        $user = $request->user();
        abort_unless($user !== null, 403);
        $canManage = $user->canManageOwnRayon() && $event->family_care_id === $user->family_care_id;

        if (! $canManage && ! $event->status->isVisibleToMember()) {
            abort(403, 'Acara berstatus Draft hanya dapat dilihat oleh Leader Rayon FC.');
        }

        $fc = $event->familyCare;

        $requestedTab = (string) $request->query('tab', 'detail');
        $isDraft = $event->status === EventStatus::Draft;
        $allowedTabs = ['detail'];
        if ($canManage) {
            if (! $isDraft) {
                $allowedTabs[] = 'attendance';
                $allowedTabs[] = 'feedback';
            }
            $allowedTabs[] = 'manage';
        }
        $activeTab = in_array($requestedTab, $allowedTabs, true) ? $requestedTab : 'detail';

        View::share('ogMeta', [
            'title' => $event->title.' — '.($fc?->name ?? 'Rayon FC'),
            'description' => $event->description
                ? Str::limit(strip_tags($event->description), 150)
                : sprintf('%s · %s WIB', $event->eventTypeName(), $event->scheduled_at->translatedFormat('d M Y H:i')),
            'image' => $event->posterUrl() ?? url('/img/logoHM.png'),
            'url' => route('events.show', ['event' => $event->id]),
        ]);

        $canRsvp = $user->is_active
            && $user->family_care_id !== null
            && $user->family_care_id === $event->family_care_id;
        $myRsvpRecord = $canRsvp
            ? $event->rsvps()->where('user_id', $user->id)->first()
            : null;
        $myRsvp = $myRsvpRecord?->response?->value;
        $myRsvpDeclineReason = $myRsvpRecord?->decline_reason;

        $attendanceMembers = [];
        $attendanceSummary = ['present' => 0, 'absent' => 0, 'excused' => 0, 'unmarked' => 0];
        $rsvpSummary = null;
        if ($canManage) {
            $existingAttendances = $event->attendances()->get()->keyBy('user_id');
            $rsvpsByUserId = $event->rsvps()->get()->keyBy('user_id');
            $rsvpSummary = ['going' => 0, 'declined' => 0, 'pending' => 0];
            $eventDateFormatted = $event->scheduled_at->translatedFormat('d M Y · H:i').' WIB';
            $fcName = $fc?->name ?? 'Rayon FC';
            $eventShareUrl = route('events.show', ['event' => $event->id]);

            $fcUsers = User::query()
                ->forFamilyCare($event->family_care_id)
                ->where('is_active', true)
                ->with('roles')
                ->orderBy('name')
                ->get()
                ->sortBy(static function (User $u): string {
                    $rank = $u->isLeaderRayonFc() ? '1' : ($u->isMemberFc() ? '2' : '3');

                    return $rank.'_'.mb_strtolower($u->name);
                })
                ->values();

            foreach ($fcUsers as $member) {
                $record = $existingAttendances->get($member->id);
                $statusVal = $record?->status?->value;
                $rsvpRecord = $rsvpsByUserId->get($member->id);
                $rsvpVal = $rsvpRecord?->response?->value;
                $rsvpReason = $rsvpRecord?->decline_reason;
                $canMemberRsvp = $member->isHeadDepartFc()
                    || $member->isLeaderWilayahFc()
                    || $member->isLeaderRayonFc()
                    || $member->isMemberFc()
                    || $member->isFuTeam();

                $rsvpWhatsappUrl = null;
                if ($canMemberRsvp && $member->phone !== null) {
                    if ($rsvpVal === null) {
                        $rsvpWhatsappUrl = PhoneNormalizer::toWhatsAppUrl(
                            $member->phone,
                            "Shalom {$member->name}! Jangan lupa konfirmasi kehadiran untuk acara *{$event->title}* ({$eventDateFormatted}) di {$fcName} ya. Detail & RSVP: {$eventShareUrl}"
                        );
                    } elseif ($rsvpVal === EventRsvpResponse::Declined->value) {
                        $rsvpWhatsappUrl = PhoneNormalizer::toWhatsAppUrl(
                            $member->phone,
                            "Shalom {$member->name}, terima kasih sudah mengabari bahwa kamu berhalangan hadir di *{$event->title}* ({$eventDateFormatted}). Kami doakan semuanya dilancarkan ya!"
                        );
                    }
                }

                if ($statusVal === 'present') {
                    $attendanceSummary['present']++;
                } elseif ($statusVal === 'absent') {
                    $attendanceSummary['absent']++;
                } elseif ($statusVal === 'excused') {
                    $attendanceSummary['excused']++;
                } else {
                    $attendanceSummary['unmarked']++;
                }

                if ($canMemberRsvp) {
                    if ($rsvpVal === 'going') {
                        $rsvpSummary['going']++;
                    } elseif ($rsvpVal === 'declined') {
                        $rsvpSummary['declined']++;
                    } else {
                        $rsvpSummary['pending']++;
                    }
                }

                $tierRole = $member->fcTierRole();
                $attendanceMembers[] = [
                    'user_id' => $member->id,
                    'member_code' => $member->member_code,
                    'name' => $member->name,
                    'phone' => $member->phone,
                    'birth_date_formatted' => $member->birth_date?->translatedFormat('d M Y'),
                    'role' => $tierRole->value,
                    'role_label' => $tierRole->label(),
                    'status' => $statusVal,
                    'checked_in_at_formatted' => $record?->checked_in_at?->format('H:i') ? $record->checked_in_at->format('H:i').' WIB' : null,
                    'rsvp_response' => $rsvpVal,
                    'rsvp_decline_reason' => $rsvpReason,
                    'rsvp_whatsapp_url' => $rsvpWhatsappUrl,
                    'can_rsvp' => $canMemberRsvp,
                ];
            }
        }

        $feedbackPayload = null;
        if ($canManage) {
            $feedbacks = $event->feedbacks()
                ->orderBy('is_reviewed')
                ->orderByDesc('needs_prayer_care')
                ->orderByDesc('created_at')
                ->get();

            $feedbackPayload = [
                'feedback_pin' => $event->feedback_pin,
                'pin_expires_at' => $event->pin_expires_at?->toIso8601String(),
                'pin_expires_formatted' => $event->pin_expires_at?->translatedFormat('d M Y, H:i') ? $event->pin_expires_at->translatedFormat('d M Y, H:i').' WIB' : null,
                'pin_expires_human' => $event->pin_expires_at?->diffForHumans(),
                'is_pin_active' => $event->isPinActive(),
                'feedback_url' => $event->feedback_pin ? url('/feedback?pin='.$event->feedback_pin) : null,
                'summary' => [
                    'total' => $feedbacks->count(),
                    'unreviewed_count' => $feedbacks->where('is_reviewed', false)->count(),
                    'prayer_care_count' => $feedbacks->where('needs_prayer_care', true)->count(),
                    'critique_count' => $feedbacks->filter(static fn (Feedback $fb): bool => ! empty(trim((string) $fb->suggestion_critique)))->count(),
                ],
                'items' => $feedbacks->map(static fn (Feedback $fb): array => [
                    'id' => $fb->id,
                    'word_understanding' => $fb->word_understanding->value,
                    'word_understanding_label' => $fb->word_understanding->label(),
                    'word_explanation' => $fb->word_explanation,
                    'atmosphere_feeling' => $fb->atmosphere_feeling->value,
                    'atmosphere_feeling_label' => $fb->atmosphere_feeling->label(),
                    'atmosphere_explanation' => $fb->atmosphere_explanation,
                    'suggestion_critique' => $fb->suggestion_critique,
                    'needs_prayer_care' => $fb->needs_prayer_care,
                    'prayer_request' => $fb->prayer_request,
                    'contact_name' => $fb->contact_name,
                    'contact_info' => $fb->contact_info,
                    'is_reviewed' => $fb->is_reviewed,
                    'created_at_human' => $fb->created_at?->diffForHumans() ?? 'Baru saja',
                    'created_at_formatted' => $fb->created_at?->translatedFormat('d M Y · H:i').' WIB',
                ])->values()->all(),
            ];
        }

        $eventTypes = $canManage
            ? EventType::query()
                ->forFamilyCare($event->family_care_id)
                ->where(static function ($q) use ($event): void {
                    $q->where('is_active', true)->orWhere('id', $event->event_type_id);
                })
                ->orderBy('name')
                ->get()
                ->map(static fn (EventType $t): array => [
                    'id' => $t->id,
                    'name' => $t->name,
                    'is_active' => $t->is_active,
                ])
                ->all()
            : [];

        return Inertia::render('Events/Show', [
            'familyCareName' => $fc?->name ?? 'Rayon FC',
            'event' => [
                'id' => $event->id,
                'family_care_code' => $fc?->code ?? 'FC',
                'family_care_name' => $fc?->name ?? 'Rayon FC',
                'wilayah_name' => $fc?->wilayah?->name,
                'title' => $event->title,
                'event_type_id' => $event->event_type_id,
                'event_type_name' => $event->eventTypeName(),
                'status' => $event->status->value,
                'status_label' => $event->status->label(),
                'is_locked' => $event->isDone(),
                'scheduled_at' => $event->scheduled_at->toIso8601String(),
                'scheduled_at_input' => $event->scheduled_at->format('Y-m-d\TH:i'),
                'event_date_formatted' => $event->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                'duration_minutes' => $event->duration_minutes,
                'location' => $event->location,
                'description' => $event->description,
                'devotion_title' => $event->devotion_title,
                'devotion_verses' => array_values($event->devotion_verses ?? []),
                'devotion_content' => $event->devotion_content,
                'poster_url' => $event->posterUrl(),
                'gdrive_archive_url' => $event->gdrive_archive_url,
                'share_url' => route('events.show', ['event' => $event->id]),
                'photos' => $event->photos->map(static fn (EventPhoto $p): array => [
                    'id' => $p->id,
                    'url' => $p->photoUrl(),
                    'caption' => $p->caption,
                    'sort_order' => $p->sort_order,
                ])->values()->all(),
            ],
            'activeTab' => $activeTab,
            'canManageEvents' => $canManage,
            'canRsvp' => $canRsvp,
            'myRsvp' => $myRsvp,
            'myRsvpDeclineReason' => $myRsvpDeclineReason,
            'rsvpSummary' => $rsvpSummary,
            'attendanceMembers' => $attendanceMembers,
            'attendanceSummary' => $attendanceSummary,
            'feedbackData' => $feedbackPayload,
            'eventTypes' => $eventTypes,
            'maxHighlightPhotos' => EventPhoto::MAX_PHOTOS_PER_EVENT,
        ]);
    }

    public function update(
        Request $request,
        Event $event,
        CompressEventImageAction $compressor
    ): RedirectResponse {
        $this->ensureSameFamilyCare($request, $event);
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);
        $this->ensureNotDone($event);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'event_type_id' => [
                'required',
                'uuid',
                Rule::exists('event_types', 'id')->where('family_care_id', $event->family_care_id),
            ],
            'scheduled_at' => ['required', 'date'],
            'duration_minutes' => ['nullable', 'integer', 'min:15', 'max:720'],
            'location' => ['nullable', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:3000'],
            'gdrive_archive_url' => ['nullable', 'url:http,https', 'max:500'],
            'devotion_title' => ['nullable', 'string', 'max:180'],
            'devotion_verses' => ['nullable', 'array'],
            'devotion_verses.*' => ['nullable', 'string', 'max:100'],
            'devotion_content' => ['nullable', 'string', 'max:5000'],
            'poster' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'remove_poster' => ['nullable', 'boolean'],
        ], [
            'gdrive_archive_url.url' => 'Tautan arsip harus berupa URL HTTP/HTTPS yang valid.',
        ]);

        $parsedSchedule = Carbon::parse((string) $validated['scheduled_at']);
        if (
            $event->status === EventStatus::Draft
            && ! $parsedSchedule->equalTo($event->scheduled_at)
            && $parsedSchedule->isPast()
        ) {
            return redirect()->back()->withErrors([
                'scheduled_at' => 'Tanggal dan jam acara Draft tidak boleh diubah ke masa lalu.',
            ]);
        }

        $posterPath = $event->poster_path;

        if ($request->boolean('remove_poster') && $posterPath !== null) {
            $compressor->deleteIfExists($posterPath);
            $posterPath = null;
        }

        if ($request->hasFile('poster')) {
            $compressor->deleteIfExists($posterPath);
            $posterPath = $compressor->execute($request->file('poster'), $event->family_care_id, 'poster');
        }

        $verses = array_values(array_filter(
            array_map(static fn (mixed $v): string => trim((string) $v), $validated['devotion_verses'] ?? []),
            static fn (string $v): bool => $v !== ''
        ));

        $payload = [
            'title' => trim((string) $validated['title']),
            'event_type_id' => (string) $validated['event_type_id'],
            'scheduled_at' => $parsedSchedule,
            'duration_minutes' => (int) ($validated['duration_minutes'] ?? $event->duration_minutes ?? 90),
            'location' => ! empty($validated['location']) ? trim((string) $validated['location']) : null,
            'description' => ! empty($validated['description']) ? trim((string) $validated['description']) : null,
            'poster_path' => $posterPath,
            'gdrive_archive_url' => ! empty($validated['gdrive_archive_url']) ? trim((string) $validated['gdrive_archive_url']) : null,
            'devotion_title' => ! empty($validated['devotion_title']) ? trim((string) $validated['devotion_title']) : null,
            'devotion_verses' => $verses !== [] ? $verses : null,
            'devotion_content' => ! empty($validated['devotion_content']) ? trim((string) $validated['devotion_content']) : null,
        ];

        $event->update($payload);

        return redirect()
            ->route('events.show', ['event' => $event->id, 'tab' => 'manage'])
            ->with('status', "Detail acara \"{$event->title}\" berhasil diperbarui.");
    }

    public function updateStatus(
        Request $request,
        Event $event,
        GenerateEventPinAction $pinAction
    ): RedirectResponse {
        $this->ensureSameFamilyCare($request, $event);
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);
        $this->ensureNotDone($event);

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in([EventStatus::Published->value, EventStatus::Done->value])],
        ]);

        $nextStatus = EventStatus::from((string) $validated['status']);

        $isDraftToPublished = $event->status === EventStatus::Draft && $nextStatus === EventStatus::Published;
        $isPublishedToDone = $event->status === EventStatus::Published && $nextStatus === EventStatus::Done;

        if (! $isDraftToPublished && ! $isPublishedToDone) {
            throw ValidationException::withMessages([
                'status' => 'Transisi status acara tidak diizinkan.',
            ]);
        }

        $payload = ['status' => $nextStatus];

        if ($isDraftToPublished && ! $event->isPinActive()) {
            $payload['feedback_pin'] = $pinAction->execute(4);
            $payload['pin_expires_at'] = now()->addHours(24);
        } elseif ($isPublishedToDone) {
            $payload['feedback_pin'] = null;
            $payload['pin_expires_at'] = null;
        }

        $event->update($payload);

        $statusMessage = $isPublishedToDone
            ? "Acara \"{$event->title}\" ditandai Done dan telah dikunci secara permanen."
            : "Acara \"{$event->title}\" berhasil dipublikasikan.";

        return redirect()
            ->route('events.show', ['event' => $event->id, 'tab' => 'detail'])
            ->with('status', $statusMessage);
    }

    public function uploadPhotos(
        Request $request,
        Event $event,
        CompressEventImageAction $compressor
    ): RedirectResponse {
        $this->ensureSameFamilyCare($request, $event);
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);
        $this->ensureNotDone($event);

        if ($event->status !== EventStatus::Published) {
            return redirect()->back()->withErrors([
                'photos' => 'Foto highlight dapat diunggah saat acara berstatus Published.',
            ]);
        }

        $request->validate([
            'photos' => ['required', 'array', 'min:1', 'max:4'],
            'photos.*' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'captions' => ['nullable', 'array'],
            'captions.*' => ['nullable', 'string', 'max:180'],
        ]);

        $existingCount = $event->photos()->count();
        $uploadedFiles = $request->file('photos', []);
        $captions = $request->input('captions', []);

        if (($existingCount + count($uploadedFiles)) > EventPhoto::MAX_PHOTOS_PER_EVENT) {
            return redirect()->back()->withErrors([
                'photos' => 'Maksimal '.EventPhoto::MAX_PHOTOS_PER_EVENT.' foto highlight per acara.',
            ]);
        }

        $nextOrder = ((int) $event->photos()->max('sort_order')) + 1;
        foreach ($uploadedFiles as $idx => $file) {
            $path = $compressor->execute($file, $event->family_care_id, 'highlight');
            $caption = isset($captions[$idx]) && trim((string) $captions[$idx]) !== ''
                ? trim((string) $captions[$idx])
                : null;

            EventPhoto::query()->create([
                'family_care_id' => $event->family_care_id,
                'event_id' => $event->id,
                'photo_path' => $path,
                'caption' => $caption,
                'sort_order' => $nextOrder++,
            ]);
        }

        return redirect()
            ->route('events.show', ['event' => $event->id, 'tab' => 'manage'])
            ->with('status', count($uploadedFiles).' foto highlight berhasil diunggah (< 300KB).');
    }

    public function destroyPhoto(
        Request $request,
        Event $event,
        EventPhoto $photo,
        CompressEventImageAction $compressor
    ): RedirectResponse {
        $this->ensureSameFamilyCare($request, $event);
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon() && $photo->event_id === $event->id, 403);
        $this->ensureNotDone($event);

        $compressor->deleteIfExists($photo->photo_path);
        $photo->delete();

        return redirect()
            ->route('events.show', ['event' => $event->id, 'tab' => 'manage'])
            ->with('status', 'Foto highlight berhasil dihapus.');
    }

    public function saveAttendance(Request $request, Event $event): RedirectResponse
    {
        $this->ensureSameFamilyCare($request, $event);
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);
        $this->ensureNotDone($event);
        abort_unless($event->status === EventStatus::Published, 403);

        $validated = $request->validate([
            'records' => ['required', 'array', 'min:1'],
            'records.*.user_id' => [
                'required',
                'uuid',
                Rule::exists('users', 'id')->where('family_care_id', $event->family_care_id),
            ],
            'records.*.status' => ['required', 'string', Rule::in(['present', 'absent', 'excused'])],
        ]);

        foreach ($validated['records'] as $record) {
            $status = (string) $record['status'];
            EventAttendance::query()->updateOrCreate(
                [
                    'event_id' => $event->id,
                    'user_id' => (string) $record['user_id'],
                ],
                [
                    'family_care_id' => $event->family_care_id,
                    'status' => $status,
                    'checked_in_by' => $actor->id,
                    'checked_in_at' => $status === 'present' ? now() : null,
                ]
            );
        }

        return redirect()
            ->route('events.show', ['event' => $event->id, 'tab' => 'attendance'])
            ->with('status', 'Kehadiran berhasil disimpan.');
    }

    public function destroyAttendance(Request $request, Event $event, User $user): RedirectResponse
    {
        $this->ensureSameFamilyCare($request, $event);
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);
        $this->ensureNotDone($event);
        abort_unless($event->status === EventStatus::Published, 403);

        EventAttendance::query()
            ->where('event_id', $event->id)
            ->where('user_id', $user->id)
            ->delete();

        return redirect()
            ->route('events.show', ['event' => $event->id, 'tab' => 'attendance'])
            ->with('status', "Catatan kehadiran {$user->name} dibatalkan.");
    }

    public function quickAddParticipant(Request $request, Event $event): RedirectResponse
    {
        $this->ensureSameFamilyCare($request, $event);
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);
        $this->ensureNotDone($event);
        abort_unless($event->status === EventStatus::Published, 403);

        $event->loadMissing('familyCare');

        $request->merge([
            'phone' => PhoneNormalizer::normalize($request->input('phone')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:24', Rule::unique('users', 'phone')],
            'birth_date' => ['nullable', 'date', 'before_or_equal:today'],
            'mark_present' => ['nullable', 'boolean'],
        ], [
            'phone.unique' => 'Nomor HP ini sudah terdaftar di direktori. Cari namanya di kolom pencarian absensi.',
        ]);

        $participant = User::query()->create([
            'wilayah_id' => $event->familyCare?->wilayah_id,
            'family_care_id' => $event->family_care_id,
            'member_code' => MemberCodeGenerator::generate(),
            'name' => trim((string) $validated['name']),
            'phone' => $validated['phone'] ?? null,
            'email' => null,
            'password' => null,
            'birth_date' => ! empty($validated['birth_date']) ? $validated['birth_date'] : null,
            'joined_at' => now()->toDateString(),
            'became_member_at' => null,
            'has_served_as_rayon_leader' => false,
            'is_whitelisted' => false,
            'is_active' => true,
        ]);

        $participant->syncRoles([AppRole::Participant->value]);

        FamilyCareMembershipHistory::query()->create([
            'user_id' => $participant->id,
            'wilayah_id' => $event->familyCare?->wilayah_id,
            'family_care_id' => $event->family_care_id,
            'from_role' => null,
            'to_role' => AppRole::Participant->value,
            'reason' => MembershipChangeReason::Joined,
            'effective_date' => now()->toDateString(),
            'changed_by' => $actor->id,
        ]);

        $markPresent = $request->boolean('mark_present', true);
        if ($markPresent) {
            EventAttendance::query()->create([
                'family_care_id' => $event->family_care_id,
                'event_id' => $event->id,
                'user_id' => $participant->id,
                'status' => AttendanceStatus::Present,
                'checked_in_by' => $actor->id,
                'checked_in_at' => now(),
            ]);
        }

        $statusMessage = $markPresent
            ? "Tamu baru \"{$participant->name}\" berhasil didaftarkan sebagai Participant dan dicatat hadir."
            : "Tamu baru \"{$participant->name}\" berhasil didaftarkan sebagai Participant.";

        return redirect()
            ->route('events.show', ['event' => $event->id, 'tab' => 'attendance'])
            ->with('status', $statusMessage);
    }

    public function destroy(
        Request $request,
        Event $event,
        CompressEventImageAction $compressor
    ): RedirectResponse {
        $this->ensureSameFamilyCare($request, $event);
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);
        $this->ensureNotDone($event);

        $event->load('photos');
        $compressor->deleteIfExists($event->poster_path);
        foreach ($event->photos as $photo) {
            $compressor->deleteIfExists($photo->photo_path);
        }

        $title = $event->title;
        $event->delete();

        return redirect()
            ->route('events.index')
            ->with('status', "Acara \"{$title}\" telah dihapus.");
    }
}
