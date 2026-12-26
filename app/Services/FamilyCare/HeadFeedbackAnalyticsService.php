<?php

declare(strict_types=1);

namespace App\Services\FamilyCare;

use App\Enums\AtmosphereFeeling;
use App\Enums\WordUnderstanding;
use App\Models\FamilyCare;
use App\Models\Feedback;
use App\Models\Wilayah;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class HeadFeedbackAnalyticsService
{
    /**
     * Build cross-Wilayah and cross-Rayon anonymous feedback analytics for Head Depart FC
     * using SQL aggregations and server-side pagination.
     *
     * @return array<string, mixed>
     */
    public function getAnalytics(
        string $month = 'all',
        ?string $wilayahId = null,
        ?string $familyCareId = null,
        string $dimension = 'all',
        string $wordUnderstanding = 'all',
        string $atmosphereFeeling = 'all',
        string $reviewStatus = 'all',
        string $search = ''
    ): array {
        $normalizedMonth = $this->normalizeMonth($month);
        $normalizedDimension = in_array($dimension, ['all', 'word', 'atmosphere', 'critique', 'prayer'], true)
            ? $dimension
            : 'all';

        $wilayahs = Wilayah::query()
            ->orderByDesc('is_active')
            ->orderBy('code')
            ->get();

        if ($wilayahId !== null && $wilayahs->firstWhere('id', $wilayahId) === null) {
            $wilayahId = null;
        }

        $allRayons = FamilyCare::query()
            ->with('wilayah')
            ->orderByDesc('is_active')
            ->orderBy('code')
            ->get();

        $scopedRayonOptions = $wilayahId !== null
            ? $allRayons->where('wilayah_id', $wilayahId)->values()
            : $allRayons;

        if ($familyCareId !== null && $scopedRayonOptions->firstWhere('id', $familyCareId) === null) {
            $familyCareId = null;
        }

        $baseQuery = $this->buildBaseQuery($normalizedMonth, $wilayahId, $familyCareId);

        // SQL KPI aggregation (portable ANSI SQL for SQLite & MySQL 8.4)
        $kpiRow = (clone $baseQuery)
            ->selectRaw("
                COUNT(*) as total_feedbacks,
                COUNT(DISTINCT family_care_id) as rayons_with_feedback,
                SUM(CASE WHEN is_reviewed = 0 THEN 1 ELSE 0 END) as unreviewed_count,
                SUM(CASE WHEN suggestion_critique IS NOT NULL AND TRIM(suggestion_critique) != '' THEN 1 ELSE 0 END) as critique_count,
                SUM(CASE WHEN needs_prayer_care = 1 THEN 1 ELSE 0 END) as prayer_care_count,
                SUM(CASE WHEN word_understanding IN ('understood', 'very_understood') THEN 1 ELSE 0 END) as positive_word_count,
                SUM(CASE WHEN atmosphere_feeling IN ('very_warm', 'friendly') THEN 1 ELSE 0 END) as positive_atmosphere_count
            ")
            ->first();

        $totalFeedbacks = (int) ($kpiRow->total_feedbacks ?? 0);
        $positiveWordCount = (int) ($kpiRow->positive_word_count ?? 0);
        $positiveAtmosphereCount = (int) ($kpiRow->positive_atmosphere_count ?? 0);

        $kpis = [
            'total_feedbacks' => $totalFeedbacks,
            'unreviewed_count' => (int) ($kpiRow->unreviewed_count ?? 0),
            'critique_count' => (int) ($kpiRow->critique_count ?? 0),
            'prayer_care_count' => (int) ($kpiRow->prayer_care_count ?? 0),
            'positive_word_pct' => $totalFeedbacks > 0
                ? (int) round(($positiveWordCount / $totalFeedbacks) * 100)
                : 0,
            'positive_atmosphere_pct' => $totalFeedbacks > 0
                ? (int) round(($positiveAtmosphereCount / $totalFeedbacks) * 100)
                : 0,
            'rayons_with_feedback' => (int) ($kpiRow->rayons_with_feedback ?? 0),
        ];

        $wordCounts = (clone $baseQuery)
            ->selectRaw('word_understanding, COUNT(*) as cnt')
            ->groupBy('word_understanding')
            ->pluck('cnt', 'word_understanding');

        $atmoCounts = (clone $baseQuery)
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

        // SQL Wilayah Comparison aggregation
        $wilayahStatsQuery = DB::table('feedbacks')
            ->join('family_cares', 'family_cares.id', '=', 'feedbacks.family_care_id')
            ->join('events', 'events.id', '=', 'feedbacks.event_id');

        if ($normalizedMonth !== 'all') {
            $monthStart = Carbon::createFromFormat('!Y-m', $normalizedMonth)->startOfMonth();
            $monthEnd = $monthStart->copy()->endOfMonth();
            $wilayahStatsQuery->whereBetween('events.scheduled_at', [$monthStart, $monthEnd]);
        }
        if ($wilayahId !== null) {
            $wilayahStatsQuery->where('family_cares.wilayah_id', $wilayahId);
        }

        $wilayahStats = $wilayahStatsQuery
            ->selectRaw("
                family_cares.wilayah_id as wilayah_id,
                COUNT(*) as total_feedbacks,
                SUM(CASE WHEN feedbacks.word_understanding IN ('very_not_understood', 'not_understood') OR feedbacks.atmosphere_feeling IN ('awkward', 'indifferent') THEN 1 ELSE 0 END) as needs_attention_count,
                SUM(CASE WHEN feedbacks.is_reviewed = 0 THEN 1 ELSE 0 END) as unreviewed_count,
                SUM(CASE WHEN feedbacks.needs_prayer_care = 1 THEN 1 ELSE 0 END) as prayer_care_count,
                SUM(CASE WHEN feedbacks.word_understanding IN ('understood', 'very_understood') THEN 1 ELSE 0 END) as positive_word_count,
                SUM(CASE WHEN feedbacks.atmosphere_feeling IN ('very_warm', 'friendly') THEN 1 ELSE 0 END) as positive_atmosphere_count
            ")
            ->groupBy('family_cares.wilayah_id')
            ->get()
            ->keyBy('wilayah_id');

        $wilayahsForComparison = $wilayahId !== null
            ? $wilayahs->where('id', $wilayahId)->values()
            : $wilayahs->where('is_active', true)->values();

        $wilayahComparison = $wilayahsForComparison->map(static function (Wilayah $w) use ($wilayahStats): array {
            $row = $wilayahStats->get($w->id);
            $total = (int) ($row->total_feedbacks ?? 0);
            $needsAttention = (int) ($row->needs_attention_count ?? 0);
            $positiveWord = (int) ($row->positive_word_count ?? 0);
            $positiveAtmo = (int) ($row->positive_atmosphere_count ?? 0);

            return [
                'wilayah_id' => $w->id,
                'code' => $w->code,
                'name' => $w->name,
                'color_token' => $w->color_token,
                'total_feedbacks' => $total,
                'positive_count' => max(0, $total - $needsAttention),
                'needs_attention_count' => $needsAttention,
                'unreviewed_count' => (int) ($row->unreviewed_count ?? 0),
                'prayer_care_count' => (int) ($row->prayer_care_count ?? 0),
                'positive_word_pct' => $total > 0 ? (int) round(($positiveWord / $total) * 100) : 0,
                'positive_atmosphere_pct' => $total > 0 ? (int) round(($positiveAtmo / $total) * 100) : 0,
            ];
        })->values()->all();

        // SQL Rayon Watchlist aggregation
        $rayonStats = (clone $baseQuery)
            ->selectRaw("
                family_care_id,
                COUNT(*) as total_feedbacks,
                SUM(CASE WHEN is_reviewed = 0 THEN 1 ELSE 0 END) as unreviewed_count,
                SUM(CASE WHEN word_understanding IN ('very_not_understood', 'not_understood') OR atmosphere_feeling IN ('awkward', 'indifferent') THEN 1 ELSE 0 END) as needs_attention_count,
                SUM(CASE WHEN suggestion_critique IS NOT NULL AND TRIM(suggestion_critique) != '' THEN 1 ELSE 0 END) as critique_count,
                SUM(CASE WHEN needs_prayer_care = 1 THEN 1 ELSE 0 END) as prayer_care_count,
                SUM(CASE WHEN word_understanding IN ('understood', 'very_understood') THEN 1 ELSE 0 END) as positive_word_count,
                SUM(CASE WHEN atmosphere_feeling IN ('very_warm', 'friendly') THEN 1 ELSE 0 END) as positive_atmosphere_count
            ")
            ->groupBy('family_care_id')
            ->get()
            ->keyBy('family_care_id');

        $rayonBreakdown = $scopedRayonOptions
            ->map(static function (FamilyCare $fc) use ($rayonStats): array {
                $row = $rayonStats->get($fc->id);
                $total = (int) ($row->total_feedbacks ?? 0);
                $positiveWord = (int) ($row->positive_word_count ?? 0);
                $positiveAtmo = (int) ($row->positive_atmosphere_count ?? 0);

                return [
                    'family_care_id' => $fc->id,
                    'code' => $fc->code,
                    'name' => $fc->name,
                    'wilayah_id' => $fc->wilayah_id,
                    'wilayah_code' => $fc->wilayah?->code,
                    'wilayah_name' => $fc->wilayah?->name,
                    'color_token' => $fc->color_token,
                    'total_feedbacks' => $total,
                    'unreviewed_count' => (int) ($row->unreviewed_count ?? 0),
                    'needs_attention_count' => (int) ($row->needs_attention_count ?? 0),
                    'critique_count' => (int) ($row->critique_count ?? 0),
                    'prayer_care_count' => (int) ($row->prayer_care_count ?? 0),
                    'positive_word_pct' => $total > 0 ? (int) round(($positiveWord / $total) * 100) : 0,
                    'positive_atmosphere_pct' => $total > 0 ? (int) round(($positiveAtmo / $total) * 100) : 0,
                ];
            })
            ->sortBy([
                ['needs_attention_count', 'desc'],
                ['unreviewed_count', 'desc'],
                ['total_feedbacks', 'desc'],
                ['code', 'asc'],
            ])
            ->values()
            ->all();

        // Detailed paginated list (read-only for Head Depart FC)
        $detailQuery = $this->buildBaseQuery($normalizedMonth, $wilayahId, $familyCareId)
            ->with(['event.eventType', 'familyCare.wilayah']);

        if ($normalizedDimension === 'critique') {
            $detailQuery->whereNotNull('suggestion_critique')
                ->where('suggestion_critique', '!=', '');
        } elseif ($normalizedDimension === 'prayer') {
            $detailQuery->where('needs_prayer_care', true);
        }

        if ($wordUnderstanding !== 'all' && WordUnderstanding::tryFrom($wordUnderstanding) !== null) {
            $detailQuery->where('word_understanding', $wordUnderstanding);
        }

        if ($atmosphereFeeling !== 'all' && AtmosphereFeeling::tryFrom($atmosphereFeeling) !== null) {
            $detailQuery->where('atmosphere_feeling', $atmosphereFeeling);
        }

        if ($reviewStatus === 'unreviewed') {
            $detailQuery->where('is_reviewed', false);
        } elseif ($reviewStatus === 'reviewed') {
            $detailQuery->where('is_reviewed', true);
        }

        $cleanSearch = trim($search);
        if ($cleanSearch !== '') {
            $detailQuery->where(static function (Builder $q) use ($cleanSearch): void {
                $q->where('word_explanation', 'like', "%{$cleanSearch}%")
                    ->orWhere('atmosphere_explanation', 'like', "%{$cleanSearch}%")
                    ->orWhere('suggestion_critique', 'like', "%{$cleanSearch}%")
                    ->orWhere('prayer_request', 'like', "%{$cleanSearch}%")
                    ->orWhere('contact_name', 'like', "%{$cleanSearch}%")
                    ->orWhere('contact_info', 'like', "%{$cleanSearch}%")
                    ->orWhereHas('event', static fn (Builder $eq) => $eq->where('title', 'like', "%{$cleanSearch}%"))
                    ->orWhereHas('familyCare', static fn (Builder $fq) => $fq->where('name', 'like', "%{$cleanSearch}%"));
            });
        }

        $paginator = $detailQuery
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
                'family_care_id' => $fb->family_care_id,
                'family_care_code' => $fb->familyCare?->code ?? 'FC',
                'family_care_name' => $fb->familyCare?->name ?? 'Rayon FC',
                'wilayah_id' => $fb->familyCare?->wilayah_id,
                'wilayah_code' => $fb->familyCare?->wilayah?->code,
                'wilayah_name' => $fb->familyCare?->wilayah?->name,
                'color_token' => $fb->familyCare?->color_token ?? 'violet',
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

        return [
            'kpis' => $kpis,
            'wordBreakdown' => $wordBreakdown,
            'atmosphereBreakdown' => $atmosphereBreakdown,
            'wilayahComparison' => $wilayahComparison,
            'rayonBreakdown' => $rayonBreakdown,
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
            'wilayahOptions' => $wilayahs->map(static fn (Wilayah $w): array => [
                'id' => $w->id,
                'code' => $w->code,
                'name' => $w->name,
                'region' => $w->region,
                'is_active' => $w->is_active,
            ])->values()->all(),
            'rayonOptions' => $scopedRayonOptions->map(static fn (FamilyCare $fc): array => [
                'id' => $fc->id,
                'wilayah_id' => $fc->wilayah_id,
                'code' => $fc->code,
                'name' => $fc->name,
                'wilayah_name' => $fc->wilayah?->name,
                'is_active' => $fc->is_active,
            ])->values()->all(),
            'wordOptions' => WordUnderstanding::options(),
            'atmosphereOptions' => AtmosphereFeeling::options(),
            'filters' => [
                'month' => $normalizedMonth,
                'wilayah_id' => $wilayahId ?? 'all',
                'family_care_id' => $familyCareId ?? 'all',
                'dimension' => $normalizedDimension,
                'word_understanding' => $wordUnderstanding,
                'atmosphere_feeling' => $atmosphereFeeling,
                'review_status' => $reviewStatus,
                'search' => $cleanSearch,
            ],
        ];
    }

    /**
     * @return Builder<Feedback>
     */
    private function buildBaseQuery(string $month, ?string $wilayahId, ?string $familyCareId): Builder
    {
        $query = Feedback::query();

        if ($month !== 'all') {
            $monthStart = Carbon::createFromFormat('!Y-m', $month)->startOfMonth();
            $monthEnd = $monthStart->copy()->endOfMonth();

            $query->whereHas('event', static function (Builder $q) use ($monthStart, $monthEnd): void {
                $q->whereBetween('scheduled_at', [$monthStart, $monthEnd]);
            });
        }

        if ($familyCareId !== null) {
            $query->where('family_care_id', $familyCareId);
        } elseif ($wilayahId !== null) {
            $query->whereHas('familyCare', static function (Builder $q) use ($wilayahId): void {
                $q->where('wilayah_id', $wilayahId);
            });
        }

        return $query;
    }

    private function normalizeMonth(string $month): string
    {
        $trimmed = trim($month);
        if ($trimmed === '' || $trimmed === 'all') {
            return 'all';
        }

        if (preg_match('/^(20\d{2})-(0[1-9]|1[0-2])$/', $trimmed) === 1) {
            $parsed = Carbon::createFromFormat('!Y-m', $trimmed);
            if ($parsed !== false) {
                return $parsed->format('Y-m');
            }
        }

        return 'all';
    }
}
