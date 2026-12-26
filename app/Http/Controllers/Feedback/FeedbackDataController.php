<?php

declare(strict_types=1);

namespace App\Http\Controllers\Feedback;

use App\Actions\Events\GenerateEventPinAction;
use App\Enums\AtmosphereFeeling;
use App\Enums\EventStatus;
use App\Enums\WordUnderstanding;
use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\FamilyCare;
use App\Models\Feedback;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class FeedbackDataController extends Controller
{
    public function index(Request $request): Response
    {
        $actor = $request->user();
        abort_unless($actor !== null && $actor->canManageOwnRayon(), 403);

        $fcId = (string) $actor->family_care_id;
        $fc = FamilyCare::query()->findOrFail($fcId);

        $dimension = (string) $request->query('dimension', 'all');
        if (! in_array($dimension, ['all', 'word', 'atmosphere', 'critique', 'prayer'], true)) {
            $dimension = 'all';
        }

        $eventIdFilter = (string) $request->query('event_id', 'all');
        $wordFilter = (string) $request->query('word_understanding', 'all');
        $atmoFilter = (string) $request->query('atmosphere_feeling', 'all');
        $reviewStatusFilter = (string) $request->query('review_status', 'all');
        $searchFilter = trim((string) $request->query('search', ''));

        $events = Event::query()
            ->forFamilyCare($fcId)
            ->with('eventType')
            ->withCount('feedbacks')
            ->orderByDesc('scheduled_at')
            ->get();

        // Events ready for Feedback (Published) — displayed BEFORE the dimension tabs & list
        $readyFeedbackEvents = $events
            ->filter(static fn (Event $e): bool => $e->status === EventStatus::Published)
            ->sortBy('scheduled_at')
            ->values()
            ->map(static fn (Event $ev): array => [
                'id' => $ev->id,
                'title' => $ev->title,
                'event_type_name' => $ev->eventTypeName(),
                'event_date_formatted' => $ev->scheduled_at->translatedFormat('d M Y · H:i').' WIB',
                'feedback_pin' => $ev->feedback_pin,
                'is_pin_active' => $ev->isPinActive(),
                'pin_expires_human' => $ev->pin_expires_at?->diffForHumans(),
                'feedbacks_count' => (int) $ev->feedbacks_count,
                'feedback_tab_url' => route('events.show', ['event' => $ev->id, 'tab' => 'feedback']),
                'guest_portal_url' => $ev->feedback_pin ? url('/feedback?pin='.$ev->feedback_pin) : null,
            ])
            ->all();

        // SQL KPI & Breakdown Aggregations (portable ANSI SQL for SQLite + MySQL 8.4)
        $baseScope = Feedback::query()->forFamilyCare($fcId);
        if ($eventIdFilter !== 'all' && Str::isUuid($eventIdFilter)) {
            $baseScope->where('event_id', $eventIdFilter);
        }

        $kpiRow = (clone $baseScope)
            ->selectRaw("
                COUNT(*) as total_feedbacks,
                SUM(CASE WHEN is_reviewed = 0 THEN 1 ELSE 0 END) as unreviewed_count,
                SUM(CASE WHEN suggestion_critique IS NOT NULL AND TRIM(suggestion_critique) != '' THEN 1 ELSE 0 END) as critique_count,
                SUM(CASE WHEN needs_prayer_care = 1 THEN 1 ELSE 0 END) as prayer_care_count
            ")
            ->first();

        $kpis = [
            'total_feedbacks' => (int) ($kpiRow->total_feedbacks ?? 0),
            'unreviewed_count' => (int) ($kpiRow->unreviewed_count ?? 0),
            'critique_count' => (int) ($kpiRow->critique_count ?? 0),
            'prayer_care_count' => (int) ($kpiRow->prayer_care_count ?? 0),
        ];

        $wordCounts = (clone $baseScope)
            ->selectRaw('word_understanding, COUNT(*) as cnt')
            ->groupBy('word_understanding')
            ->pluck('cnt', 'word_understanding');

        $atmoCounts = (clone $baseScope)
            ->selectRaw('atmosphere_feeling, COUNT(*) as cnt')
            ->groupBy('atmosphere_feeling')
            ->pluck('cnt', 'atmosphere_feeling');

        $wordBreakdown = array_map(
            static fn (WordUnderstanding $case): array => [
                'value' => $case->value,
                'label' => $case->label(),
                'count' => (int) ($wordCounts[$case->value] ?? 0),
            ],
            WordUnderstanding::cases()
        );

        $atmosphereBreakdown = array_map(
            static fn (AtmosphereFeeling $case): array => [
                'value' => $case->value,
                'label' => $case->label(),
                'count' => (int) ($atmoCounts[$case->value] ?? 0),
            ],
            AtmosphereFeeling::cases()
        );

        $filteredQuery = Feedback::query()
            ->forFamilyCare($fcId)
            ->with(['event.eventType']);

        if ($eventIdFilter !== 'all' && Str::isUuid($eventIdFilter)) {
            $filteredQuery->where('event_id', $eventIdFilter);
        }

        if ($dimension === 'critique') {
            $filteredQuery->whereNotNull('suggestion_critique')
                ->where('suggestion_critique', '!=', '');
        } elseif ($dimension === 'prayer') {
            $filteredQuery->where('needs_prayer_care', true);
        }

        if ($wordFilter !== 'all' && WordUnderstanding::tryFrom($wordFilter) !== null) {
            $filteredQuery->where('word_understanding', $wordFilter);
        }

        if ($atmoFilter !== 'all' && AtmosphereFeeling::tryFrom($atmoFilter) !== null) {
            $filteredQuery->where('atmosphere_feeling', $atmoFilter);
        }

        if ($reviewStatusFilter === 'unreviewed') {
            $filteredQuery->where('is_reviewed', false);
        } elseif ($reviewStatusFilter === 'reviewed') {
            $filteredQuery->where('is_reviewed', true);
        }

        if ($searchFilter !== '') {
            $filteredQuery->where(static function ($q) use ($searchFilter): void {
                $q->where('word_explanation', 'like', "%{$searchFilter}%")
                    ->orWhere('atmosphere_explanation', 'like', "%{$searchFilter}%")
                    ->orWhere('suggestion_critique', 'like', "%{$searchFilter}%")
                    ->orWhere('prayer_request', 'like', "%{$searchFilter}%")
                    ->orWhere('contact_name', 'like', "%{$searchFilter}%")
                    ->orWhere('contact_info', 'like', "%{$searchFilter}%");
            });
        }

        $paginator = $filteredQuery
            ->orderBy('is_reviewed')
            ->orderByDesc('needs_prayer_care')
            ->orderByDesc('created_at')
            ->paginate(25)
            ->withQueryString();

        $feedbacks = collect($paginator->items())
            ->map(static fn (Feedback $fb): array => [
                'id' => $fb->id,
                'event_id' => $fb->event_id,
                'event_title' => $fb->event?->title ?? 'Pertemuan Rayon',
                'event_type_label' => $fb->event?->eventTypeName() ?? 'Regular Rayon',
                'event_date' => $fb->event?->scheduled_at?->translatedFormat('d M Y') ?? '-',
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
                'created_at_formatted' => $fb->created_at?->translatedFormat('d M Y · H:i') ?? '-',
            ])
            ->values()
            ->all();

        $eventOptions = $events
            ->map(static fn (Event $ev): array => [
                'id' => $ev->id,
                'title' => $ev->title,
                'event_date_formatted' => $ev->scheduled_at->translatedFormat('d M Y'),
                'feedbacks_count' => (int) $ev->feedbacks_count,
            ])
            ->all();

        return Inertia::render('FeedbackData/Index', [
            'familyCareName' => $fc->name,
            'readyEvents' => $readyFeedbackEvents,
            'kpis' => $kpis,
            'wordBreakdown' => $wordBreakdown,
            'atmosphereBreakdown' => $atmosphereBreakdown,
            'wordOptions' => WordUnderstanding::options(),
            'atmosphereOptions' => AtmosphereFeeling::options(),
            'events' => $eventOptions,
            'feedbacks' => $feedbacks,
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
            'filters' => [
                'dimension' => $dimension,
                'event_id' => $eventIdFilter,
                'word_understanding' => $wordFilter,
                'atmosphere_feeling' => $atmoFilter,
                'review_status' => $reviewStatusFilter,
                'search' => $searchFilter,
            ],
        ]);
    }

    public function regeneratePin(
        Request $request,
        Event $event,
        GenerateEventPinAction $pinAction
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless(
            $actor !== null
                && $actor->canManageOwnRayon()
                && $event->family_care_id === $actor->family_care_id
                && $event->status === EventStatus::Published,
            403
        );

        $newPin = $pinAction->execute(4);
        $event->update([
            'feedback_pin' => $newPin,
            'pin_expires_at' => now()->addHours(24),
        ]);

        return redirect()
            ->back()
            ->with('status', "PIN baru {$newPin} aktif selama 24 jam untuk \"{$event->title}\".");
    }

    public function expirePin(Request $request, Event $event): RedirectResponse
    {
        $actor = $request->user();
        abort_unless(
            $actor !== null
                && $actor->canManageOwnRayon()
                && $event->family_care_id === $actor->family_care_id
                && $event->status === EventStatus::Published,
            403
        );

        $event->update([
            'pin_expires_at' => now()->subMinute(),
        ]);

        return redirect()
            ->back()
            ->with('status', "PIN feedback untuk \"{$event->title}\" telah dinonaktifkan.");
    }

    public function toggleReview(Request $request, Feedback $feedback): RedirectResponse
    {
        $actor = $request->user();
        abort_unless(
            $actor !== null
                && $actor->canManageOwnRayon()
                && $feedback->family_care_id === $actor->family_care_id,
            403
        );

        $nextState = ! $feedback->is_reviewed;
        $feedback->update(['is_reviewed' => $nextState]);

        Cache::forget("fc:{$feedback->family_care_id}:unreviewed_feedback_count");

        return redirect()
            ->back()
            ->with('status', $nextState ? 'Feedback ditandai sudah dievaluasi.' : 'Feedback ditandai belum dibahas.');
    }
}
