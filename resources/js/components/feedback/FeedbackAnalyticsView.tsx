import { Head, router } from '@inertiajs/react';
import {
    HeartHandshake,
    Search,
    X,
} from 'lucide-react';
import * as React from 'react';

import { EmptyState } from '@/components/shared/EmptyState';
import {
    ActiveFilterChips,
    type FilterChip,
    FilterSheetModal,
    FilterTriggerButton,
} from '@/components/shared/FilterSheetModal';
import { PageHeader } from '@/components/shared/PageHeader';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { type ViewMode, ViewModeToggle } from '@/components/shared/ViewModeToggle';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import { getFcColor } from '@/lib/fc-colors';
import type {
    FeedbackBreakdownItem,
    FeedbackChoiceOption,
    HeadFeedbackItem,
    HeadFeedbackRayonSummary,
    HeadFeedbackWilayahSummary,
    PaginationMeta,
} from '@/types';

const HeadFeedbackChart = React.lazy(() => import('@/pages/Head/Partials/HeadFeedbackChart'));

export interface FeedbackAnalyticsBaseProps {
    kpis: {
        total_feedbacks: number;
        unreviewed_count: number;
        critique_count: number;
        prayer_care_count: number;
        positive_word_pct: number;
        positive_atmosphere_pct: number;
        rayons_with_feedback: number;
    };
    wordBreakdown: FeedbackBreakdownItem[];
    atmosphereBreakdown: FeedbackBreakdownItem[];
    wilayahComparison: HeadFeedbackWilayahSummary[];
    rayonBreakdown: HeadFeedbackRayonSummary[];
    feedbacks: HeadFeedbackItem[];
    pagination?: PaginationMeta;
    wilayahOptions: Array<{
        id: string;
        code: string;
        name: string;
        region: string | null;
        is_active: boolean;
    }>;
    rayonOptions: Array<{
        id: string;
        wilayah_id: string | null;
        code: string;
        name: string;
        wilayah_name: string | null;
        is_active: boolean;
    }>;
    wordOptions: FeedbackChoiceOption[];
    atmosphereOptions: FeedbackChoiceOption[];
    filters: {
        month: string;
        wilayah_id: string;
        family_care_id: string;
        dimension: 'all' | 'word' | 'atmosphere' | 'critique' | 'prayer';
        word_understanding: string;
        atmosphere_feeling: string;
        review_status: string;
        search: string;
    };
}

interface FeedbackAnalyticsViewProps extends FeedbackAnalyticsBaseProps {
    scopeMode: 'head' | 'wilayah';
    routeName: 'head.feedback.index' | 'wilayah.feedback';
    contextLabel: string;
    headTitle: string;
    eyebrow: string;
    title: string;
    description: string;
    showWilayahFilter: boolean;
    selectedWilayahId?: string;
}

export function FeedbackAnalyticsView({
    scopeMode,
    routeName,
    contextLabel,
    headTitle,
    eyebrow,
    title,
    description,
    showWilayahFilter,
    selectedWilayahId,
    kpis,
    wordBreakdown = [],
    atmosphereBreakdown = [],
    wilayahComparison = [],
    rayonBreakdown = [],
    feedbacks = [],
    pagination,
    wilayahOptions = [],
    rayonOptions = [],
    wordOptions = [],
    atmosphereOptions = [],
    filters,
}: FeedbackAnalyticsViewProps): React.ReactElement {
    const [viewMode, setViewMode] = React.useState<ViewMode>('cards');
    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [filterOpen, setFilterOpen] = React.useState(false);
    const [draftMonth, setDraftMonth] = React.useState(filters?.month ?? 'all');
    const [draftWilayah, setDraftWilayah] = React.useState(
        scopeMode === 'wilayah'
            ? (selectedWilayahId ?? filters?.wilayah_id ?? 'all')
            : (filters?.wilayah_id ?? 'all'),
    );
    const [draftRayon, setDraftRayon] = React.useState(filters?.family_care_id ?? 'all');
    const [draftWord, setDraftWord] = React.useState(filters?.word_understanding ?? 'all');
    const [draftAtmosphere, setDraftAtmosphere] = React.useState(
        filters?.atmosphere_feeling ?? 'all',
    );
    const [draftReviewStatus, setDraftReviewStatus] = React.useState(
        filters?.review_status ?? 'all',
    );

    React.useEffect(() => {
        setSearchInput(filters?.search ?? '');
    }, [filters?.search]);

    const openFilterSheet = (): void => {
        setDraftMonth(filters?.month ?? 'all');
        setDraftWilayah(
            scopeMode === 'wilayah'
                ? (selectedWilayahId ?? filters?.wilayah_id ?? 'all')
                : (filters?.wilayah_id ?? 'all'),
        );
        setDraftRayon(filters?.family_care_id ?? 'all');
        setDraftWord(filters?.word_understanding ?? 'all');
        setDraftAtmosphere(filters?.atmosphere_feeling ?? 'all');
        setDraftReviewStatus(filters?.review_status ?? 'all');
        setFilterOpen(true);
    };

    const activeDimension = filters?.dimension ?? 'all';
    const totalCount = Math.max(kpis?.total_feedbacks ?? 0, 1);

    const chartData = React.useMemo(() => {
        if (scopeMode === 'wilayah') {
            return rayonBreakdown.map((r) => ({
                code: r.code,
                name: r.name,
                positive_count: Math.max(0, r.total_feedbacks - r.needs_attention_count),
                needs_attention_count: r.needs_attention_count,
            }));
        }
        return wilayahComparison;
    }, [scopeMode, rayonBreakdown, wilayahComparison]);

    const applyFilters = (overrides: Partial<FeedbackAnalyticsBaseProps['filters']>): void => {
        const nextWilayahId =
            overrides.wilayah_id ?? (scopeMode === 'wilayah' ? (selectedWilayahId ?? filters?.wilayah_id ?? 'all') : (filters?.wilayah_id ?? 'all'));
        const nextRayonId =
            overrides.wilayah_id !== undefined && overrides.family_care_id === undefined
                ? 'all'
                : (overrides.family_care_id ?? filters?.family_care_id ?? 'all');

        const next = {
            month: overrides.month ?? filters?.month ?? 'all',
            wilayah_id: nextWilayahId,
            family_care_id: nextRayonId,
            dimension: overrides.dimension ?? activeDimension,
            word_understanding:
                overrides.word_understanding ?? filters?.word_understanding ?? 'all',
            atmosphere_feeling:
                overrides.atmosphere_feeling ?? filters?.atmosphere_feeling ?? 'all',
            review_status: overrides.review_status ?? filters?.review_status ?? 'all',
            search: overrides.search !== undefined ? overrides.search : searchInput,
        };

        const queryWilayah = showWilayahFilter
            ? (next.wilayah_id === 'all' ? undefined : next.wilayah_id)
            : undefined;

        router.get(
            route(routeName),
            {
                month: next.month === 'all' || next.month === '' ? undefined : next.month,
                wilayah_id: queryWilayah,
                family_care_id: next.family_care_id === 'all' ? undefined : next.family_care_id,
                dimension: next.dimension === 'all' ? undefined : next.dimension,
                word_understanding:
                    next.word_understanding === 'all' ? undefined : next.word_understanding,
                atmosphere_feeling:
                    next.atmosphere_feeling === 'all' ? undefined : next.atmosphere_feeling,
                review_status: next.review_status === 'all' ? undefined : next.review_status,
                search: next.search.trim() !== '' ? next.search.trim() : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const dimensionTabs: Array<{
        key: FeedbackAnalyticsBaseProps['filters']['dimension'];
        label: string;
    }> = [
        { key: 'all', label: 'Semua' },
        { key: 'word', label: 'Firman' },
        { key: 'atmosphere', label: 'Penerimaan' },
        { key: 'critique', label: `Saran & Kritik (${kpis?.critique_count ?? 0})` },
        { key: 'prayer', label: `Prayer & Care (${kpis?.prayer_care_count ?? 0})` },
    ];

    const filterChips = React.useMemo<FilterChip[]>(() => {
        const chips: FilterChip[] = [];
        if (filters.month !== 'all' && filters.month !== '') {
            chips.push({
                key: 'month',
                label: `Bulan: ${filters.month}`,
                onRemove: () => applyFilters({ month: 'all' }),
            });
        }
        if (showWilayahFilter && scopeMode === 'head' && filters.wilayah_id !== 'all') {
            const w = wilayahOptions.find((item) => item.id === filters.wilayah_id);
            chips.push({
                key: 'wilayah_id',
                label: w ? `${w.code} · ${w.region ?? w.name}` : 'Wilayah terpilih',
                onRemove: () => applyFilters({ wilayah_id: 'all', family_care_id: 'all' }),
            });
        }
        if (filters.family_care_id !== 'all') {
            const r = rayonOptions.find((item) => item.id === filters.family_care_id);
            chips.push({
                key: 'family_care_id',
                label: r ? `${r.code} · ${r.name}` : 'Rayon terpilih',
                onRemove: () => applyFilters({ family_care_id: 'all' }),
            });
        }
        if (filters.word_understanding !== 'all') {
            const o = wordOptions.find((item) => item.value === filters.word_understanding);
            chips.push({
                key: 'word_understanding',
                label: `Firman: ${o?.label ?? filters.word_understanding}`,
                onRemove: () => applyFilters({ word_understanding: 'all' }),
            });
        }
        if (filters.atmosphere_feeling !== 'all') {
            const o = atmosphereOptions.find((item) => item.value === filters.atmosphere_feeling);
            chips.push({
                key: 'atmosphere_feeling',
                label: `Penerimaan: ${o?.label ?? filters.atmosphere_feeling}`,
                onRemove: () => applyFilters({ atmosphere_feeling: 'all' }),
            });
        }
        if (filters.review_status !== 'all') {
            chips.push({
                key: 'review_status',
                label:
                    filters.review_status === 'unreviewed' ? 'Belum Dibahas' : 'Sudah Dievaluasi',
                onRemove: () => applyFilters({ review_status: 'all' }),
            });
        }
        return chips;
    }, [filters, showWilayahFilter, scopeMode, wilayahOptions, rayonOptions, wordOptions, atmosphereOptions]);

    const resetAllFilters = (): void => {
        setSearchInput('');
        setFilterOpen(false);
        applyFilters(
            scopeMode === 'head'
                ? {
                      month: 'all',
                      wilayah_id: 'all',
                      family_care_id: 'all',
                      word_understanding: 'all',
                      atmosphere_feeling: 'all',
                      review_status: 'all',
                      search: '',
                  }
                : {
                      month: 'all',
                      family_care_id: 'all',
                      word_understanding: 'all',
                      atmosphere_feeling: 'all',
                      review_status: 'all',
                      search: '',
                  },
        );
    };

    const draftRayonOptions = React.useMemo(() => {
        if (!showWilayahFilter || scopeMode !== 'head' || draftWilayah === 'all') {
            return rayonOptions;
        }
        return rayonOptions.filter((r) => r.wilayah_id === draftWilayah);
    }, [showWilayahFilter, scopeMode, draftWilayah, rayonOptions]);

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title={headTitle} />

            <div className="space-y-10">
                <PageHeader
                    eyebrow={eyebrow}
                    title={title}
                    description={description}
                    actions={<ViewModeToggle value={viewMode} onChange={setViewMode} />}
                />

                {/* Unified Search & Filter Sheet Trigger */}
                <section className="space-y-2.5">
                    <div className="flex items-center gap-2">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters({ search: searchInput });
                            }}
                            className="flex min-w-0 flex-1 gap-2"
                        >
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Cari teks, acara, atau rayon..."
                                    className="h-11 w-full rounded-lg bg-secondary pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                />
                            </div>
                        </form>

                        <FilterTriggerButton
                            activeCount={filterChips.length}
                            onClick={openFilterSheet}
                            ariaLabel="Buka filter analitik feedback"
                        />
                    </div>

                    <ActiveFilterChips chips={filterChips} onResetAll={resetAllFilters} />
                </section>

                <FilterSheetModal
                    open={filterOpen}
                    onOpenChange={setFilterOpen}
                    title="Filter Analitik Feedback"
                    description="Saring periode, cakupan wilayah atau rayon, dan kategori masukan anonim."
                    onReset={resetAllFilters}
                    onApply={() => {
                        setFilterOpen(false);
                        applyFilters({
                            month: draftMonth === '' ? 'all' : draftMonth,
                            wilayah_id: showWilayahFilter ? draftWilayah : undefined,
                            family_care_id: draftRayon,
                            word_understanding: draftWord,
                            atmosphere_feeling: draftAtmosphere,
                            review_status: draftReviewStatus,
                        });
                    }}
                >
                    <div className="space-y-1.5">
                        <Label htmlFor="fa-filter-month">Periode Bulan</Label>
                        <div className="flex items-center gap-2">
                            <input
                                id="fa-filter-month"
                                type="month"
                                value={draftMonth === 'all' ? '' : draftMonth}
                                onChange={(e) =>
                                    setDraftMonth(e.target.value ? e.target.value : 'all')
                                }
                                className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 font-mono text-base tabular-nums text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                            />
                            {draftMonth !== 'all' && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setDraftMonth('all')}
                                    className="h-11 shrink-0 rounded-lg text-xs text-muted-foreground sm:h-10"
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>

                    {showWilayahFilter && (
                        <div className="space-y-1.5">
                            <Label htmlFor="fa-filter-wilayah">Wilayah FC</Label>
                            <select
                                id="fa-filter-wilayah"
                                value={draftWilayah}
                                onChange={(e) => {
                                    setDraftWilayah(e.target.value);
                                    if (scopeMode === 'head') {
                                        setDraftRayon('all');
                                    }
                                }}
                                className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                            >
                                {scopeMode === 'head' && (
                                    <option value="all">
                                        Semua Wilayah ({wilayahOptions.length})
                                    </option>
                                )}
                                {wilayahOptions.map((w) => (
                                    <option key={w.id} value={w.id}>
                                        {w.code} — {w.region ?? w.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label htmlFor="fa-filter-rayon">Rayon FC</Label>
                        <select
                            id="fa-filter-rayon"
                            value={draftRayon}
                            onChange={(e) => setDraftRayon(e.target.value)}
                            className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                        >
                            <option value="all">
                                Semua Rayon ({draftRayonOptions.length})
                            </option>
                            {draftRayonOptions.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.code} — {r.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-border/70 pt-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="fa-filter-word">Firman</Label>
                            <select
                                id="fa-filter-word"
                                value={draftWord}
                                onChange={(e) => setDraftWord(e.target.value)}
                                className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                            >
                                <option value="all">Semua Firman</option>
                                {wordOptions.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="fa-filter-atmosphere">Penerimaan</Label>
                            <select
                                id="fa-filter-atmosphere"
                                value={draftAtmosphere}
                                onChange={(e) => setDraftAtmosphere(e.target.value)}
                                className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                            >
                                <option value="all">Semua Perasaan</option>
                                {atmosphereOptions.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="fa-filter-status">Status Evaluasi</Label>
                        <select
                            id="fa-filter-status"
                            value={draftReviewStatus}
                            onChange={(e) => setDraftReviewStatus(e.target.value)}
                            className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                        >
                            <option value="all">Semua Status</option>
                            <option value="unreviewed">Belum Dibahas</option>
                            <option value="reviewed">Sudah Dievaluasi</option>
                        </select>
                    </div>
                </FilterSheetModal>

                {/* Unboxed 5-Metric KPI Strip */}
                <section className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-border/80 py-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-0 lg:gap-y-0 lg:divide-x lg:divide-border/80">
                    <div className="lg:pr-5">
                        <div className="text-xs text-muted-foreground">Total Masukan</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                            {kpis?.total_feedbacks ?? 0}
                        </div>
                        <div className="mt-1 text-xs tabular-nums text-muted-foreground">
                            Dari {kpis?.rayons_with_feedback ?? 0} rayon
                        </div>
                    </div>

                    <div className="lg:px-5">
                        <div className="text-xs text-muted-foreground">Firman Positif</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                            {kpis?.positive_word_pct ?? 0}%
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Mengerti &amp; Sangat Mengerti
                        </div>
                    </div>

                    <div className="lg:px-5">
                        <div className="text-xs text-muted-foreground">Penerimaan Positif</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                            {kpis?.positive_atmosphere_pct ?? 0}%
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Ramah &amp; Sangat Hangat
                        </div>
                    </div>

                    <div className="lg:px-5">
                        <div className="text-xs text-muted-foreground">Belum Dibahas</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                            {kpis?.unreviewed_count ?? 0}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Menunggu evaluasi rayon
                        </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 lg:pl-5">
                        <div className="text-xs text-muted-foreground">Prayer &amp; Care</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-primary">
                            {kpis?.prayer_care_count ?? 0}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Pokok doa &amp; pendampingan
                        </div>
                    </div>
                </section>

                {/* Horizontal Distribution Breakdowns */}
                <section className="grid grid-cols-1 gap-8 md:grid-cols-2">
                    <div className="space-y-3">
                        <h2 className="font-heading text-sm font-semibold text-ink">
                            Distribusi Pemahaman Firman
                        </h2>
                        <div className="space-y-2.5">
                            {wordBreakdown.map((item) => {
                                const pct = Math.round((item.count / totalCount) * 100);
                                return (
                                    <div key={item.value} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-foreground">{item.label}</span>
                                            <span className="font-mono tabular-nums text-muted-foreground">
                                                {item.count} ({pct}%)
                                            </span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-border/75">
                                            <div
                                                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <h2 className="font-heading text-sm font-semibold text-ink">
                            Distribusi Suasana &amp; Penerimaan
                        </h2>
                        <div className="space-y-2.5">
                            {atmosphereBreakdown.map((item) => {
                                const pct = Math.round((item.count / totalCount) * 100);
                                return (
                                    <div key={item.value} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-foreground">{item.label}</span>
                                            <span className="font-mono tabular-nums text-muted-foreground">
                                                {item.count} ({pct}%)
                                            </span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-border/75">
                                            <div
                                                className="h-full rounded-full bg-emerald-600 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Varied-Rhythm Sentiment Comparison & Ranked Rayon Watchlist */}
                <section className="grid grid-cols-1 gap-8 border-t border-border/80 pt-8 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <div>
                            <h2 className="font-heading text-base font-semibold text-ink">
                                {scopeMode === 'wilayah'
                                    ? 'Perbandingan Sentimen per Rayon'
                                    : 'Perbandingan Sentimen per Wilayah'}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Masukan positif dibanding masukan yang memerlukan perhatian (kurang paham / canggung)
                            </p>
                        </div>

                        {chartData.length === 0 ? (
                            <EmptyState
                                title={
                                    scopeMode === 'wilayah'
                                        ? 'Belum ada Rayon aktif pada wilayah ini'
                                        : 'Belum ada Wilayah aktif'
                                }
                            />
                        ) : (
                            <React.Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
                                <HeadFeedbackChart data={chartData} />
                            </React.Suspense>
                        )}
                    </div>

                    <div className="space-y-4 lg:col-span-5">
                        <div>
                            <h2 className="font-heading text-base font-semibold text-ink">
                                Daftar Pantau Rayon
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Diurutkan dari yang paling membutuhkan perhatian. Klik rayon untuk memfilter rincian
                            </p>
                        </div>

                        {rayonBreakdown.length === 0 ? (
                            <EmptyState title="Belum ada Rayon pada cakupan ini" />
                        ) : (
                            <div className="max-h-72 divide-y divide-border/70 overflow-y-auto rounded-xl bg-secondary/65 px-4">
                                {rayonBreakdown.map((r) => {
                                    const selected = filters.family_care_id === r.family_care_id;
                                    const color = getFcColor(r.color_token);
                                    return (
                                        <button
                                            key={r.family_care_id}
                                            type="button"
                                            onClick={() =>
                                                applyFilters({
                                                    family_care_id: selected
                                                        ? 'all'
                                                        : r.family_care_id,
                                                })
                                            }
                                            className={`flex min-h-12 w-full items-center justify-between gap-3 py-3 text-left transition-colors duration-150 ${
                                                selected ? 'text-primary' : 'hover:text-primary'
                                            }`}
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`h-2 w-2 shrink-0 rounded-full ${color.dot}`}
                                                    />
                                                    <span className="truncate text-sm font-medium text-ink">
                                                        {r.name}
                                                    </span>
                                                </div>
                                                <div className="mt-0.5 text-xs text-muted-foreground">
                                                    {scopeMode === 'head' && (
                                                        <>{r.wilayah_code ?? '-'} · </>
                                                    )}
                                                    <span className="font-mono tabular-nums">
                                                        {r.total_feedbacks} masukan
                                                    </span>
                                                    {r.unreviewed_count > 0 && (
                                                        <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                                                            {' '}
                                                            · {r.unreviewed_count} belum dibahas
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right font-mono text-xs tabular-nums">
                                                {r.needs_attention_count > 0 ? (
                                                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                                                        {r.needs_attention_count} perhatian
                                                    </span>
                                                ) : (
                                                    <span className="text-muted-foreground">
                                                        {r.total_feedbacks > 0
                                                            ? `${r.positive_word_pct}% positif`
                                                            : 'Kosong'}
                                                    </span>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </section>

                {/* Dimension Tabs & Sub-Filters */}
                <div className="space-y-4 border-t border-border/80 pt-8">
                    <div className="no-scrollbar flex items-center gap-6 overflow-x-auto border-b border-border/80">
                        {dimensionTabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => applyFilters({ dimension: tab.key })}
                                className={`-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-0.5 text-sm whitespace-nowrap tabular-nums transition-colors duration-150 ${
                                    activeDimension === tab.key
                                        ? 'border-primary font-medium text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-ink'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Read-Only Feedback List / Table */}
                {feedbacks.length === 0 ? (
                    <EmptyState
                        title="Tidak ada feedback sesuai filter"
                        description="Ubah periode, rayon, atau kata kunci pencarian untuk melihat masukan dari pertemuan lain."
                    />
                ) : viewMode === 'cards' ? (
                    <div className="divide-y divide-border/70">
                        {feedbacks.map((item) => {
                            const color = getFcColor(item.color_token);
                            return (
                                <article key={item.id} className="space-y-4 py-5">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                                                <span
                                                    className={`h-2 w-2 shrink-0 rounded-full ${color.dot}`}
                                                />
                                                {item.family_care_code}
                                            </span>
                                            {scopeMode === 'head' && item.wilayah_code && (
                                                <span>({item.wilayah_code})</span>
                                            )}
                                            <span>·</span>
                                            <span className="font-medium text-ink">
                                                {item.event_title}
                                            </span>
                                            <span>·</span>
                                            <span className="font-mono tabular-nums">
                                                {item.event_date}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <span className="inline-flex items-center gap-1.5">
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${
                                                        item.is_reviewed
                                                            ? 'bg-emerald-500'
                                                            : 'bg-amber-500'
                                                    }`}
                                                />
                                                {item.is_reviewed
                                                    ? 'Sudah Dievaluasi'
                                                    : 'Belum Dibahas'}
                                            </span>
                                            <span>{item.created_at_human}</span>
                                        </div>
                                    </div>

                                    {(activeDimension === 'all' || activeDimension === 'word') && (
                                        <div className="space-y-1">
                                            <div className="text-xs font-medium text-muted-foreground">
                                                Firman &amp; Pengajaran ·{' '}
                                                <span className="text-foreground">
                                                    {item.word_understanding_label}
                                                </span>
                                            </div>
                                            <p className="text-sm leading-relaxed text-foreground">
                                                {item.word_explanation ?? '-'}
                                            </p>
                                        </div>
                                    )}

                                    {(activeDimension === 'all' ||
                                        activeDimension === 'atmosphere') && (
                                        <div className="space-y-1">
                                            <div className="text-xs font-medium text-muted-foreground">
                                                Penerimaan ·{' '}
                                                <span className="text-foreground">
                                                    {item.atmosphere_feeling_label}
                                                </span>
                                            </div>
                                            <p className="text-sm leading-relaxed text-foreground">
                                                {item.atmosphere_explanation ?? '-'}
                                            </p>
                                        </div>
                                    )}

                                    {(activeDimension === 'all' ||
                                        activeDimension === 'critique') &&
                                        item.suggestion_critique && (
                                            <div className="space-y-1">
                                                <div className="text-xs font-medium text-muted-foreground">
                                                    Saran &amp; Kritik
                                                </div>
                                                <p className="text-sm leading-relaxed text-foreground">
                                                    {item.suggestion_critique}
                                                </p>
                                            </div>
                                        )}

                                    {(activeDimension === 'all' || activeDimension === 'prayer') &&
                                        item.needs_prayer_care && (
                                            <div className="space-y-1.5 rounded-xl border border-lavender/60 bg-accent px-4 py-3 text-xs text-accent-foreground">
                                                <div className="flex items-center gap-1.5 font-medium text-primary">
                                                    <HeartHandshake className="h-4 w-4" />
                                                    <span>
                                                        Permohonan Doa / Prayer &amp; Care
                                                    </span>
                                                </div>
                                                {item.prayer_request && (
                                                    <p className="text-sm leading-relaxed text-ink">
                                                        {item.prayer_request}
                                                    </p>
                                                )}
                                                <div className="flex flex-wrap gap-x-4 text-accent-foreground/80">
                                                    <span>
                                                        Nama: {item.contact_name || 'Anonim'}
                                                    </span>
                                                    <span>Kontak: {item.contact_info || '-'}</span>
                                                </div>
                                            </div>
                                        )}
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-border text-xs font-medium text-muted-foreground">
                                    <th className="py-3 pr-4 font-medium">Rayon &amp; Acara</th>
                                    <th className="px-3 py-3 font-medium">Firman</th>
                                    <th className="px-3 py-3 font-medium">Penerimaan</th>
                                    <th className="px-3 py-3 font-medium">Saran / Doa</th>
                                    <th className="py-3 pl-3 text-right font-medium">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/70">
                                {feedbacks.map((item) => {
                                    const color = getFcColor(item.color_token);
                                    return (
                                        <tr key={item.id} className="hover:bg-secondary/60">
                                            <td className="py-3.5 pr-4 align-top">
                                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <span
                                                        className={`h-2 w-2 shrink-0 rounded-full ${color.dot}`}
                                                    />
                                                    <span>
                                                        {item.family_care_code}
                                                        {scopeMode === 'head' && item.wilayah_code
                                                            ? ` · ${item.wilayah_code}`
                                                            : ''}
                                                    </span>
                                                </div>
                                                <div className="mt-0.5 font-medium text-ink">
                                                    {item.event_title}
                                                </div>
                                                <div className="font-mono text-xs tabular-nums text-muted-foreground">
                                                    {item.event_date}
                                                </div>
                                            </td>
                                            <td className="max-w-xs px-3 py-3.5 align-top">
                                                <div className="text-xs font-medium text-foreground">
                                                    {item.word_understanding_label}
                                                </div>
                                                <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                                    {item.word_explanation ?? '-'}
                                                </div>
                                            </td>
                                            <td className="max-w-xs px-3 py-3.5 align-top">
                                                <div className="text-xs font-medium text-foreground">
                                                    {item.atmosphere_feeling_label}
                                                </div>
                                                <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                                    {item.atmosphere_explanation ?? '-'}
                                                </div>
                                            </td>
                                            <td className="max-w-xs px-3 py-3.5 align-top text-xs text-foreground">
                                                {item.suggestion_critique && (
                                                    <div className="line-clamp-2">
                                                        {item.suggestion_critique}
                                                    </div>
                                                )}
                                                {item.needs_prayer_care && (
                                                    <div className="mt-1 font-medium text-primary">
                                                        Doa:{' '}
                                                        {item.prayer_request ??
                                                            'Ada permintaan doa'}
                                                    </div>
                                                )}
                                                {!item.suggestion_critique &&
                                                    !item.needs_prayer_care && (
                                                        <span className="text-muted-foreground">
                                                            -
                                                        </span>
                                                    )}
                                            </td>
                                            <td className="py-3.5 pl-3 text-right align-top text-xs text-muted-foreground">
                                                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                                    <span
                                                        className={`h-1.5 w-1.5 rounded-full ${
                                                            item.is_reviewed
                                                                ? 'bg-emerald-500'
                                                                : 'bg-amber-500'
                                                        }`}
                                                    />
                                                    {item.is_reviewed
                                                        ? 'Sudah Dievaluasi'
                                                        : 'Belum Dibahas'}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                <PaginationBar pagination={pagination} label="feedback" />
            </div>
        </AuthenticatedLayout>
    );
}
