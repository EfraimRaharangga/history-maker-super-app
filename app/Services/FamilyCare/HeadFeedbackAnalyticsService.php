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
use Illuminate\Support\Collection;

class HeadFeedbackAnalyticsService
{
    /**
     * Build cross-Wilayah and cross-Rayon anonymous feedback analytics for Head Depart FC.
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

        if ($familyCareId !== null) {
            $matchedRayon = $scopedRayonOptions->firstWhere('id', $familyCareId);
            if ($matchedRayon === null) {
                $familyCareId = null;
            }
        }

        // Base scope query (month + wilayah + rayon) for KPIs, distributions, and comparisons
        $scopedFeedbacks = $this->buildBaseQuery($normalizedMonth, $wilayahId, $familyCareId)
            ->with(['event.eventType', 'familyCare.wilayah'])
            ->get();

        $totalFeedbacks = $scopedFeedbacks->count();
        $positiveWordCount = $scopedFeedbacks->filter(
            static fn (Feedback $fb): bool => in_array(
                $fb->word_understanding,
                [WordUnderstanding::Understood, WordUnderstanding::VeryUnderstood],
                true
            )
        )->count();
        $positiveAtmosphereCount = $scopedFeedbacks->filter(
            static fn (Feedback $fb): bool => in_array(
                $fb->atmosphere_feeling,
                [AtmosphereFeeling::VeryWarm, AtmosphereFeeling::Friendly],
                true
            )
        )->count();

        $kpis = [
            'total_feedbacks' => $totalFeedbacks,
            'unreviewed_count' => $scopedFeedbacks->where('is_reviewed', false)->count(),
            'critique_count' => $scopedFeedbacks->filter(
                static fn (Feedback $fb): bool => ! empty(trim((string) $fb->suggestion_critique))
            )->count(),
            'prayer_care_count' => $scopedFeedbacks->where('needs_prayer_care', true)->count(),
            'positive_word_pct' => $totalFeedbacks > 0
                ? (int) round(($positiveWordCount / $totalFeedbacks) * 100)
                : 0,
            'positive_atmosphere_pct' => $totalFeedbacks > 0
                ? (int) round(($positiveAtmosphereCount / $totalFeedbacks) * 100)
                : 0,
            'rayons_with_feedback' => $scopedFeedbacks->pluck('family_care_id')->unique()->count(),
        ];

        $wordBreakdown = array_map(
            static fn (WordUnderstanding $case): array => [
                'value' => $case->value,
                'label' => $case->label(),
                'count' => $scopedFeedbacks->where('word_understanding', $case)->count(),
            ],
            WordUnderstanding::cases()
        );

        $atmosphereBreakdown = array_map(
            static fn (AtmosphereFeeling $case): array => [
                'value' => $case->value,
                'label' => $case->label(),
                'count' => $scopedFeedbacks->where('atmosphere_feeling', $case)->count(),
            ],
            AtmosphereFeeling::cases()
        );

        // Wilayah Comparison (based on month filter across Wilayahs, or selected Wilayah)
        $comparisonFeedbacks = $this->buildBaseQuery($normalizedMonth, $wilayahId, null)
            ->with(['familyCare.wilayah'])
            ->get();

        $wilayahsForComparison = $wilayahId !== null
            ? $wilayahs->where('id', $wilayahId)->values()
            : $wilayahs->where('is_active', true)->values();

        $wilayahComparison = $this->buildWilayahComparison($wilayahsForComparison, $comparisonFeedbacks);
        $rayonBreakdown = $this->buildRayonBreakdown($scopedRayonOptions, $scopedFeedbacks);

        // Detailed filtered list (read-only for Head Depart FC)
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

        $feedbacks = $detailQuery
            ->orderBy('is_reviewed')
            ->orderByDesc('needs_prayer_care')
            ->orderByDesc('created_at')
            ->get()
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
            ->all();

        return [
            'kpis' => $kpis,
            'wordBreakdown' => $wordBreakdown,
            'atmosphereBreakdown' => $atmosphereBreakdown,
            'wilayahComparison' => $wilayahComparison,
            'rayonBreakdown' => $rayonBreakdown,
            'feedbacks' => $feedbacks,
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
            $monthStart = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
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

    /**
     * @param  Collection<int, Wilayah>  $wilayahs
     * @param  Collection<int, Feedback>  $feedbacks
     * @return list<array<string, mixed>>
     */
    private function buildWilayahComparison(Collection $wilayahs, Collection $feedbacks): array
    {
        $grouped = $feedbacks->groupBy(static fn (Feedback $fb): string => (string) ($fb->familyCare?->wilayah_id ?? ''));

        return $wilayahs->map(function (Wilayah $w) use ($grouped): array {
            /** @var Collection<int, Feedback> $items */
            $items = $grouped->get($w->id, collect());
            $total = $items->count();
            $needsAttention = $items->filter(fn (Feedback $fb): bool => $this->needsAttention($fb))->count();
            $positiveWord = $items->filter(
                static fn (Feedback $fb): bool => in_array(
                    $fb->word_understanding,
                    [WordUnderstanding::Understood, WordUnderstanding::VeryUnderstood],
                    true
                )
            )->count();
            $positiveAtmo = $items->filter(
                static fn (Feedback $fb): bool => in_array(
                    $fb->atmosphere_feeling,
                    [AtmosphereFeeling::VeryWarm, AtmosphereFeeling::Friendly],
                    true
                )
            )->count();

            return [
                'wilayah_id' => $w->id,
                'code' => $w->code,
                'name' => $w->name,
                'color_token' => $w->color_token,
                'total_feedbacks' => $total,
                'positive_count' => $total - $needsAttention,
                'needs_attention_count' => $needsAttention,
                'unreviewed_count' => $items->where('is_reviewed', false)->count(),
                'prayer_care_count' => $items->where('needs_prayer_care', true)->count(),
                'positive_word_pct' => $total > 0 ? (int) round(($positiveWord / $total) * 100) : 0,
                'positive_atmosphere_pct' => $total > 0 ? (int) round(($positiveAtmo / $total) * 100) : 0,
            ];
        })->values()->all();
    }

    /**
     * @param  Collection<int, FamilyCare>  $rayons
     * @param  Collection<int, Feedback>  $feedbacks
     * @return list<array<string, mixed>>
     */
    private function buildRayonBreakdown(Collection $rayons, Collection $feedbacks): array
    {
        $grouped = $feedbacks->groupBy('family_care_id');

        return $rayons
            ->map(function (FamilyCare $fc) use ($grouped): array {
                /** @var Collection<int, Feedback> $items */
                $items = $grouped->get($fc->id, collect());
                $total = $items->count();
                $needsAttention = $items->filter(fn (Feedback $fb): bool => $this->needsAttention($fb))->count();
                $positiveWord = $items->filter(
                    static fn (Feedback $fb): bool => in_array(
                        $fb->word_understanding,
                        [WordUnderstanding::Understood, WordUnderstanding::VeryUnderstood],
                        true
                    )
                )->count();
                $positiveAtmo = $items->filter(
                    static fn (Feedback $fb): bool => in_array(
                        $fb->atmosphere_feeling,
                        [AtmosphereFeeling::VeryWarm, AtmosphereFeeling::Friendly],
                        true
                    )
                )->count();

                return [
                    'family_care_id' => $fc->id,
                    'code' => $fc->code,
                    'name' => $fc->name,
                    'wilayah_id' => $fc->wilayah_id,
                    'wilayah_code' => $fc->wilayah?->code,
                    'wilayah_name' => $fc->wilayah?->name,
                    'color_token' => $fc->color_token,
                    'total_feedbacks' => $total,
                    'unreviewed_count' => $items->where('is_reviewed', false)->count(),
                    'needs_attention_count' => $needsAttention,
                    'critique_count' => $items->filter(
                        static fn (Feedback $fb): bool => ! empty(trim((string) $fb->suggestion_critique))
                    )->count(),
                    'prayer_care_count' => $items->where('needs_prayer_care', true)->count(),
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
    }

    private function needsAttention(Feedback $fb): bool
    {
        return in_array(
            $fb->word_understanding,
            [WordUnderstanding::VeryNotUnderstood, WordUnderstanding::NotUnderstood],
            true
        ) || in_array(
            $fb->atmosphere_feeling,
            [AtmosphereFeeling::Awkward, AtmosphereFeeling::Indifferent],
            true
        );
    }

    private function normalizeMonth(string $month): string
    {
        $trimmed = trim($month);
        if ($trimmed === '' || $trimmed === 'all') {
            return 'all';
        }

        if (preg_match('/^\d{4}-\d{2}$/', $trimmed) === 1) {
            try {
                return Carbon::createFromFormat('Y-m', $trimmed)->format('Y-m');
            } catch (\Throwable) {
                return 'all';
            }
        }

        return 'all';
    }
}
