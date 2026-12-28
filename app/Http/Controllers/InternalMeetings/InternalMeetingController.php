<?php

declare(strict_types=1);

namespace App\Http\Controllers\InternalMeetings;

use App\Enums\AttendanceStatus;
use App\Enums\EventStatus;
use App\Enums\InternalMeetingScope;
use App\Enums\MeetingMode;
use App\Http\Controllers\Controller;
use App\Models\InternalMeeting;
use App\Models\InternalMeetingAttendance;
use App\Models\User;
use App\Services\FamilyCare\InternalMeetingAudienceService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class InternalMeetingController extends Controller
{
    public function index(
        Request $request,
        InternalMeetingAudienceService $audienceService
    ): Response {
        $actor = $request->user();
        abort_unless($actor !== null && $audienceService->canAccessInternalMeetings($actor), 403);
        $actor->loadMissing(['roles', 'wilayah', 'familyCare.wilayah']);

        $canCreateInternalMeetings = $actor->isHeadDepartFc() || $actor->canManageOwnWilayah();
        $creatableInternalScopes = $canCreateInternalMeetings
            ? $audienceService->creatableScopesFor($actor)
            : [];

        $searchFilter = trim((string) $request->query('search', ''));
        $requestedTab = (string) $request->query('tab', 'upcoming');
        $initialTab = $requestedTab === 'done' ? 'done' : 'upcoming';

        $internalQuery = $audienceService
            ->visibleMeetingsQuery($actor)
            ->with('wilayah')
            ->withCount([
                'attendances as present_count' => static fn ($q) => $q->where('status', AttendanceStatus::Present->value),
            ]);

        if ($searchFilter !== '') {
            $internalQuery->where(static function ($q) use ($searchFilter): void {
                $q->where('title', 'like', "%{$searchFilter}%")
                    ->orWhere('location_or_link', 'like', "%{$searchFilter}%")
                    ->orWhere('agenda_notes', 'like', "%{$searchFilter}%");
            });
        }

        $mapInternalMeeting = static function (InternalMeeting $meeting) use ($actor): array {
            return [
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
                'can_manage' => $meeting->canBeManagedBy($actor),
            ];
        };

        $internalMeetingsUpcoming = (clone $internalQuery)
            ->where('status', '!=', EventStatus::Done->value)
            ->orderBy('scheduled_at')
            ->get()
            ->map($mapInternalMeeting)
            ->values()
            ->all();

        $internalDonePaginator = (clone $internalQuery)
            ->where('status', EventStatus::Done->value)
            ->orderByDesc('scheduled_at')
            ->paginate(25, ['*'], 'done_page')
            ->withQueryString();

        $internalMeetingsDone = collect($internalDonePaginator->items())
            ->map($mapInternalMeeting)
            ->values()
            ->all();

        $contextLabel = $actor->isHeadDepartFc()
            ? 'Head Depart FC'
            : ($actor->wilayah?->name ?? $actor->familyCare?->name ?? 'Departemen FC');

        return Inertia::render('InternalMeetings/Index', [
            'contextLabel' => $contextLabel,
            'initialTab' => $initialTab,
            'canCreateInternalMeetings' => $canCreateInternalMeetings,
            'creatableInternalScopes' => $creatableInternalScopes,
            'actorWilayahName' => $actor->wilayah?->name,
            'internalMeetingsUpcoming' => $internalMeetingsUpcoming,
            'internalMeetingsDone' => $internalMeetingsDone,
            'internalMeetingsDonePagination' => [
                'current_page' => $internalDonePaginator->currentPage(),
                'last_page' => $internalDonePaginator->lastPage(),
                'per_page' => $internalDonePaginator->perPage(),
                'total' => $internalDonePaginator->total(),
                'from' => $internalDonePaginator->firstItem(),
                'to' => $internalDonePaginator->lastItem(),
                'prev_page_url' => $internalDonePaginator->previousPageUrl(),
                'next_page_url' => $internalDonePaginator->nextPageUrl(),
            ],
            'filters' => [
                'search' => $searchFilter,
            ],
        ]);
    }

    public function store(
        Request $request,
        InternalMeetingAudienceService $audienceService
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null, 403);
        $actor->loadMissing(['roles', 'wilayah']);
        abort_unless($actor->isHeadDepartFc() || $actor->canManageOwnWilayah(), 403);

        $allowedScopes = array_column($audienceService->creatableScopesFor($actor), 'value');
        abort_if($allowedScopes === [], 403);

        $isSingleScope = count($allowedScopes) === 1;

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'scope' => $isSingleScope
                ? ['nullable', 'string', Rule::in($allowedScopes)]
                : ['required', 'string', Rule::in($allowedScopes)],
            'meeting_mode' => ['nullable', 'string', Rule::in([
                MeetingMode::Offline->value,
                MeetingMode::Online->value,
            ])],
            'scheduled_at' => ['required', 'date', 'after_or_equal:now'],
            'location_or_link' => ['nullable', 'string', 'max:255'],
            'agenda_notes' => ['nullable', 'string', 'max:5000'],
        ], [
            'scheduled_at.after_or_equal' => 'Tanggal dan jam rapat tidak boleh di masa lalu.',
            'scope.required' => 'Pilih sasaran peserta rapat terlebih dahulu.',
        ]);

        $scopeValue = ! empty($validated['scope'])
            ? (string) $validated['scope']
            : $allowedScopes[0];
        $scope = InternalMeetingScope::from($scopeValue);
        $meetingMode = ! empty($validated['meeting_mode'])
            ? MeetingMode::from((string) $validated['meeting_mode'])
            : MeetingMode::Offline;

        $wilayahId = $scope === InternalMeetingScope::WilayahRayons
            ? $actor->wilayah_id
            : null;

        abort_if($scope === InternalMeetingScope::WilayahRayons && $wilayahId === null, 403);

        $meeting = InternalMeeting::query()->create([
            'scope' => $scope,
            'wilayah_id' => $wilayahId,
            'title' => trim((string) $validated['title']),
            'status' => EventStatus::Draft,
            'meeting_mode' => $meetingMode,
            'scheduled_at' => Carbon::parse((string) $validated['scheduled_at']),
            'location_or_link' => ! empty($validated['location_or_link'])
                ? trim((string) $validated['location_or_link'])
                : null,
            'agenda_notes' => ! empty($validated['agenda_notes'])
                ? trim((string) $validated['agenda_notes'])
                : null,
            'created_by' => $actor->id,
        ]);

        return redirect()
            ->route('internal-meetings.show', $meeting->id)
            ->with('status', "Meet Internal \"{$meeting->title}\" berhasil dibuat.");
    }

    public function show(
        Request $request,
        InternalMeeting $internalMeeting,
        InternalMeetingAudienceService $audienceService
    ): Response {
        $actor = $request->user();
        abort_unless($actor !== null, 403);
        $actor->loadMissing(['roles', 'wilayah', 'familyCare']);
        $internalMeeting->load(['wilayah', 'creator']);

        abort_unless($internalMeeting->canBeViewedBy($actor), 403);

        $canManage = $internalMeeting->canBeManagedBy($actor);
        $isDraft = $internalMeeting->status === EventStatus::Draft;

        $requestedTab = (string) $request->query('tab', 'detail');
        $allowedTabs = ['detail'];
        if ($canManage && ! $isDraft) {
            $allowedTabs[] = 'attendance';
        }
        $activeTab = in_array($requestedTab, $allowedTabs, true) ? $requestedTab : 'detail';

        $attendees = [];
        $attendanceSummary = null;

        if ($canManage) {
            $invitedUsers = $audienceService->getInvitedUsers($internalMeeting);
            $existingAttendances = $internalMeeting->attendances()->get()->keyBy('user_id');

            $summary = [
                'total_invited' => $invitedUsers->count(),
                'present' => 0,
                'excused' => 0,
                'absent' => 0,
                'unmarked' => 0,
            ];

            foreach ($invitedUsers as $member) {
                /** @var User $member */
                $record = $existingAttendances->get($member->id);
                $statusVal = $record?->status?->value;

                if ($statusVal === AttendanceStatus::Present->value) {
                    $summary['present']++;
                } elseif ($statusVal === AttendanceStatus::Excused->value) {
                    $summary['excused']++;
                } elseif ($statusVal === AttendanceStatus::Absent->value) {
                    $summary['absent']++;
                } else {
                    $summary['unmarked']++;
                }

                $tierRole = $member->fcTierRole();
                $contextLabel = $member->familyCare?->name
                    ?? $member->wilayah?->name
                    ?? 'Departemen FC';

                if ($member->familyCare?->wilayah?->name !== null && $member->familyCare->name !== null) {
                    $contextLabel = $member->familyCare->name.' · '.$member->familyCare->wilayah->name;
                }

                $attendees[] = [
                    'user_id' => $member->id,
                    'member_code' => $member->member_code,
                    'name' => $member->name,
                    'phone' => $member->phone,
                    'role_label' => $tierRole->label(),
                    'context_label' => $contextLabel,
                    'status' => $statusVal,
                    'checked_in_at_formatted' => $record?->checked_in_at?->format('H:i')
                        ? $record->checked_in_at->format('H:i').' WIB'
                        : null,
                ];
            }

            $attendanceSummary = $summary;
        }

        return Inertia::render('InternalMeetings/Show', [
            'meeting' => [
                'id' => $internalMeeting->id,
                'title' => $internalMeeting->title,
                'scope' => $internalMeeting->scope->value,
                'scope_label' => $internalMeeting->scope->shortLabel(),
                'scope_description' => $internalMeeting->scope->label(),
                'wilayah_name' => $internalMeeting->wilayah?->name,
                'status' => $internalMeeting->status->value,
                'status_label' => $internalMeeting->status->label(),
                'meeting_mode' => $internalMeeting->meeting_mode->value,
                'meeting_mode_label' => $internalMeeting->meeting_mode->label(),
                'is_locked' => $internalMeeting->isDone(),
                'scheduled_at' => $internalMeeting->scheduled_at->toIso8601String(),
                'scheduled_at_input' => $internalMeeting->scheduled_at->format('Y-m-d\TH:i'),
                'event_date_formatted' => $internalMeeting->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                'location_or_link' => $internalMeeting->location_or_link,
                'agenda_notes' => $internalMeeting->agenda_notes,
                'creator_name' => $internalMeeting->creator?->name,
            ],
            'activeTab' => $activeTab,
            'canManage' => $canManage,
            'attendees' => $attendees,
            'attendanceSummary' => $attendanceSummary,
            'contextLabel' => $internalMeeting->wilayah?->name ?? 'Departemen FC',
        ]);
    }

    public function update(Request $request, InternalMeeting $internalMeeting): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $internalMeeting->canBeManagedBy($actor), 403);
        abort_if(
            $internalMeeting->isDone(),
            403,
            'Meet Internal yang sudah berstatus Done bersifat permanen dan tidak dapat diubah lagi.'
        );

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'meeting_mode' => ['nullable', 'string', Rule::in([
                MeetingMode::Offline->value,
                MeetingMode::Online->value,
            ])],
            'scheduled_at' => ['required', 'date'],
            'location_or_link' => ['nullable', 'string', 'max:255'],
            'agenda_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $meetingMode = ! empty($validated['meeting_mode'])
            ? MeetingMode::from((string) $validated['meeting_mode'])
            : $internalMeeting->meeting_mode;

        $internalMeeting->update([
            'title' => trim((string) $validated['title']),
            'meeting_mode' => $meetingMode,
            'scheduled_at' => Carbon::parse((string) $validated['scheduled_at']),
            'location_or_link' => ! empty($validated['location_or_link'])
                ? trim((string) $validated['location_or_link'])
                : null,
            'agenda_notes' => ! empty($validated['agenda_notes'])
                ? trim((string) $validated['agenda_notes'])
                : null,
        ]);

        return back()->with('status', 'Detail Meet Internal berhasil diperbarui.');
    }

    public function updateStatus(Request $request, InternalMeeting $internalMeeting): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $internalMeeting->canBeManagedBy($actor), 403);
        abort_if(
            $internalMeeting->isDone(),
            403,
            'Meet Internal yang sudah berstatus Done bersifat permanen dan tidak dapat diubah lagi.'
        );

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in([
                EventStatus::Published->value,
                EventStatus::Done->value,
            ])],
        ]);

        $nextStatus = EventStatus::from((string) $validated['status']);
        $currentStatus = $internalMeeting->status;

        $isValidTransition = ($currentStatus === EventStatus::Draft && $nextStatus === EventStatus::Published)
            || ($currentStatus === EventStatus::Published && $nextStatus === EventStatus::Done);

        if (! $isValidTransition) {
            throw ValidationException::withMessages([
                'status' => 'Transisi status Meet Internal tidak diizinkan.',
            ]);
        }

        $internalMeeting->update(['status' => $nextStatus]);

        $message = $nextStatus === EventStatus::Published
            ? 'Meet Internal berhasil dipublikasikan.'
            : 'Meet Internal telah ditandai Done dan dikunci permanen.';

        return back()->with('status', $message);
    }

    public function saveAttendance(
        Request $request,
        InternalMeeting $internalMeeting,
        InternalMeetingAudienceService $audienceService
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor !== null && $internalMeeting->canBeManagedBy($actor), 403);
        abort_if(
            $internalMeeting->isDone(),
            403,
            'Meet Internal yang sudah berstatus Done bersifat permanen dan absensi tidak dapat diubah.'
        );
        abort_if(
            $internalMeeting->status !== EventStatus::Published,
            403,
            'Absensi hanya dapat dicatat saat Meet Internal berstatus Published.'
        );

        $validated = $request->validate([
            'user_id' => ['required', 'uuid'],
            'status' => ['required', 'string', Rule::in([
                AttendanceStatus::Present->value,
                AttendanceStatus::Absent->value,
                AttendanceStatus::Excused->value,
            ])],
        ]);

        $targetUserId = (string) $validated['user_id'];
        $invitedIds = $audienceService->getInvitedUsers($internalMeeting)->pluck('id')->all();

        if (! in_array($targetUserId, $invitedIds, true)) {
            throw ValidationException::withMessages([
                'user_id' => 'Pengguna ini bukan bagian dari peserta undangan Meet Internal.',
            ]);
        }

        InternalMeetingAttendance::query()->updateOrCreate(
            [
                'internal_meeting_id' => $internalMeeting->id,
                'user_id' => $targetUserId,
            ],
            [
                'status' => AttendanceStatus::from((string) $validated['status']),
                'checked_in_by' => $actor->id,
                'checked_in_at' => now(),
            ]
        );

        return back()->with('status', 'Status kehadiran berhasil disimpan.');
    }

    public function destroy(Request $request, InternalMeeting $internalMeeting): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor !== null && $internalMeeting->canBeManagedBy($actor), 403);
        abort_if(
            $internalMeeting->isDone(),
            403,
            'Meet Internal yang sudah berstatus Done bersifat permanen dan tidak dapat dihapus.'
        );

        $internalMeeting->delete();

        return redirect()
            ->route('internal-meetings.index')
            ->with('status', 'Meet Internal berhasil dihapus.');
    }
}
