import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    ExternalLink,
    HeartHandshake,
    KeyRound,
    Search,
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
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type {
    FeedbackBreakdownItem,
    FeedbackChoiceOption,
    FeedbackItem,
    PaginationMeta,
    ReadyFeedbackEvent,
} from '@/types';

interface FeedbackDataProps {
    familyCareName: string;
    readyEvents: ReadyFeedbackEvent[];
    kpis: {
        total_feedbacks: number;
        unreviewed_count: number;
        critique_count: number;
        prayer_care_count: number;
    };
    wordBreakdown: FeedbackBreakdownItem[];
    atmosphereBreakdown: FeedbackBreakdownItem[];
    wordOptions: FeedbackChoiceOption[];
    atmosphereOptions: FeedbackChoiceOption[];
    events: Array<{
        id: string;
        title: string;
        event_date_formatted: string;
        feedbacks_count: number;
    }>;
    feedbacks: FeedbackItem[];
    pagination?: PaginationMeta;
    filters: {
        dimension: 'all' | 'word' | 'atmosphere' | 'critique' | 'prayer';
        event_id: string;
        word_understanding: string;
        atmosphere_feeling: string;
        review_status: string;
        search: string;
    };
}

export default function FeedbackDataIndex({
    familyCareName,
    readyEvents = [],
    kpis,
    wordBreakdown = [],
    atmosphereBreakdown = [],
    wordOptions = [],
    atmosphereOptions = [],
    events = [],
    feedbacks = [],
    pagination,
    filters,
}: FeedbackDataProps): React.ReactElement {
    const [viewMode, setViewMode] = React.useState<ViewMode>('cards');
    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [togglingId, setTogglingId] = React.useState<string | null>(null);
    const [filterOpen, setFilterOpen] = React.useState(false);
    const [draftEventId, setDraftEventId] = React.useState(filters?.event_id ?? 'all');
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
        setDraftEventId(filters?.event_id ?? 'all');
        setDraftWord(filters?.word_understanding ?? 'all');
        setDraftAtmosphere(filters?.atmosphere_feeling ?? 'all');
        setDraftReviewStatus(filters?.review_status ?? 'all');
        setFilterOpen(true);
    };

    const activeDimension = filters?.dimension ?? 'all';
    const totalCount = Math.max(kpis?.total_feedbacks ?? 0, 1);

    const applyFilters = (overrides: Partial<FeedbackDataProps['filters']>): void => {
        const next = {
            dimension: overrides.dimension ?? activeDimension,
            event_id: overrides.event_id ?? filters?.event_id ?? 'all',
            word_understanding:
                overrides.word_understanding ?? filters?.word_understanding ?? 'all',
            atmosphere_feeling:
                overrides.atmosphere_feeling ?? filters?.atmosphere_feeling ?? 'all',
            review_status: overrides.review_status ?? filters?.review_status ?? 'all',
            search: overrides.search !== undefined ? overrides.search : searchInput,
        };

        router.get(
            route('feedback.data'),
            {
                dimension: next.dimension === 'all' ? undefined : next.dimension,
                event_id: next.event_id === 'all' ? undefined : next.event_id,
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

    const handleToggleReview = (id: string): void => {
        setTogglingId(id);
        router.patch(
            route('feedback.toggle-review', id),
            {},
            { preserveScroll: true, onFinish: () => setTogglingId(null) },
        );
    };

    const dimensionTabs: Array<{ key: FeedbackDataProps['filters']['dimension']; label: string }> = [
        { key: 'all', label: 'Semua' },
        { key: 'word', label: 'Firman' },
        { key: 'atmosphere', label: 'Penerimaan' },
        { key: 'critique', label: `Saran & Kritik (${kpis?.critique_count ?? 0})` },
        { key: 'prayer', label: `Prayer & Care (${kpis?.prayer_care_count ?? 0})` },
    ];

    const filterChips = React.useMemo<FilterChip[]>(() => {
        const chips: FilterChip[] = [];
        if (filters?.event_id && filters.event_id !== 'all') {
            const ev = events.find((item) => item.id === filters.event_id);
            chips.push({
                key: 'event_id',
                label: ev ? ev.title : 'Acara terpilih',
                onRemove: () => applyFilters({ event_id: 'all' }),
            });
        }
        if (filters?.word_understanding && filters.word_understanding !== 'all') {
            const opt = wordOptions.find((o) => o.value === filters.word_understanding);
            chips.push({
                key: 'word_understanding',
                label: `Firman: ${opt?.label ?? filters.word_understanding}`,
                onRemove: () => applyFilters({ word_understanding: 'all' }),
            });
        }
        if (filters?.atmosphere_feeling && filters.atmosphere_feeling !== 'all') {
            const opt = atmosphereOptions.find((o) => o.value === filters.atmosphere_feeling);
            chips.push({
                key: 'atmosphere_feeling',
                label: `Penerimaan: ${opt?.label ?? filters.atmosphere_feeling}`,
                onRemove: () => applyFilters({ atmosphere_feeling: 'all' }),
            });
        }
        if (filters?.review_status && filters.review_status !== 'all') {
            chips.push({
                key: 'review_status',
                label:
                    filters.review_status === 'unreviewed' ? 'Belum Dibahas' : 'Sudah Dievaluasi',
                onRemove: () => applyFilters({ review_status: 'all' }),
            });
        }
        return chips;
    }, [filters, events, wordOptions, atmosphereOptions]);

    const resetAllFilters = (): void => {
        setSearchInput('');
        setFilterOpen(false);
        applyFilters({
            event_id: 'all',
            word_understanding: 'all',
            atmosphere_feeling: 'all',
            review_status: 'all',
            search: '',
        });
    };

    return (
        <AuthenticatedLayout contextLabel={familyCareName}>
            <Head title="Data Feedback" />

            <div className="space-y-8">
                <PageHeader
                    eyebrow={familyCareName}
                    title="Evaluasi & Feedback Anonim"
                    description="Kelola PIN sesi dan masukan anonim per dimensi"
                    actions={<ViewModeToggle value={viewMode} onChange={setViewMode} />}
                />

                {/* Unboxed KPI Strip */}
                <section className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-border/80 py-5 sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0 sm:divide-x sm:divide-border/80">
                    <div className="sm:pr-5">
                        <div className="text-xs text-muted-foreground">Total Masukan</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-ink">
                            {kpis?.total_feedbacks ?? 0}
                        </div>
                    </div>
                    <div className="sm:px-5">
                        <div className="text-xs text-muted-foreground">Belum Dibahas</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                            {kpis?.unreviewed_count ?? 0}
                        </div>
                    </div>
                    <div className="sm:px-5">
                        <div className="text-xs text-muted-foreground">Saran &amp; Kritik</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-ink">
                            {kpis?.critique_count ?? 0}
                        </div>
                    </div>
                    <div className="sm:pl-5">
                        <div className="text-xs text-muted-foreground">Prayer &amp; Care</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-primary">
                            {kpis?.prayer_care_count ?? 0}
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

                {/* Ready for Feedback Section (Before Dimension Tabs & List) */}
                <section className="space-y-3 rounded-xl bg-secondary/85 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <KeyRound className="h-4 w-4 text-primary" />
                            <h2 className="font-heading text-sm font-semibold tabular-nums text-ink">
                                Event Siap Feedback ({readyEvents.length})
                            </h2>
                        </div>
                        <span className="text-xs text-muted-foreground">
                            Pilih acara untuk mengelola PIN &amp; feedback
                        </span>
                    </div>

                    {readyEvents.length === 0 ? (
                        <p className="rounded-lg bg-card px-4 py-4 text-xs text-muted-foreground">
                            Belum ada acara berstatus <strong>Published</strong> yang membuka feedback.
                        </p>
                    ) : (
                        <div className="divide-y divide-border/70 rounded-lg bg-card">
                            {readyEvents.map((ev) => (
                                <div
                                    key={ev.id}
                                    className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <Link
                                        href={ev.feedback_tab_url}
                                        className="group min-w-0 flex-1"
                                    >
                                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                            <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                    ev.is_pin_active ? 'bg-emerald-500' : 'bg-amber-500'
                                                }`}
                                            />
                                            <span>{ev.event_type_name}</span>
                                            <span>·</span>
                                            <span className="font-mono tabular-nums">{ev.event_date_formatted}</span>
                                        </div>
                                        <div className="mt-0.5 truncate font-heading text-sm font-semibold text-ink group-hover:text-primary">
                                            {ev.title}
                                        </div>
                                    </Link>

                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="rounded-md bg-accent px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-primary">
                                            PIN:{' '}
                                            {ev.is_pin_active && ev.feedback_pin
                                                ? ev.feedback_pin
                                                : 'Nonaktif'}
                                        </span>
                                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                                            {ev.feedbacks_count} masuk
                                        </span>
                                        {ev.is_pin_active && ev.guest_portal_url && (
                                            <a
                                                href={ev.guest_portal_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-ink sm:min-h-0"
                                            >
                                                <ExternalLink className="h-4 w-4" />
                                                <span>Portal</span>
                                            </a>
                                        )}
                                        <Link
                                            href={ev.feedback_tab_url}
                                            className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-primary hover:text-accent-foreground sm:min-h-0"
                                        >
                                            <span>Kelola Feedback</span>
                                            <ArrowRight className="h-4 w-4" />
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Dimension Border-Bottom Tabs */}
                <div className="space-y-4">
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

                    {/* Sub-Filter Bar: Search + Filter Sheet Trigger */}
                    <div className="space-y-2.5">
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
                                        placeholder="Cari teks masukan..."
                                        className="h-11 w-full rounded-lg bg-secondary pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                    />
                                </div>
                            </form>

                            <FilterTriggerButton
                                activeCount={filterChips.length}
                                onClick={openFilterSheet}
                                ariaLabel="Buka filter feedback"
                            />
                        </div>

                        <ActiveFilterChips chips={filterChips} onResetAll={resetAllFilters} />
                    </div>

                    <FilterSheetModal
                        open={filterOpen}
                        onOpenChange={setFilterOpen}
                        title="Filter Feedback"
                        description="Saring masukan anonim berdasarkan acara, dimensi, atau status evaluasi."
                        onReset={resetAllFilters}
                        onApply={() => {
                            setFilterOpen(false);
                            applyFilters({
                                event_id: draftEventId,
                                word_understanding: draftWord,
                                atmosphere_feeling: draftAtmosphere,
                                review_status: draftReviewStatus,
                            });
                        }}
                    >
                        <div className="space-y-1.5">
                            <Label htmlFor="fd-filter-event">Acara</Label>
                            <select
                                id="fd-filter-event"
                                value={draftEventId}
                                onChange={(e) => setDraftEventId(e.target.value)}
                                className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                            >
                                <option value="all">Semua Acara ({events.length})</option>
                                {events.map((ev) => (
                                    <option key={ev.id} value={ev.id}>
                                        {ev.event_date_formatted} — {ev.title} ({ev.feedbacks_count})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="fd-filter-word">Firman</Label>
                            <select
                                id="fd-filter-word"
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
                            <Label htmlFor="fd-filter-atmosphere">Penerimaan</Label>
                            <select
                                id="fd-filter-atmosphere"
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

                        <div className="space-y-1.5">
                            <Label htmlFor="fd-filter-status">Status Evaluasi</Label>
                            <select
                                id="fd-filter-status"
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
                </div>

                {/* Feedback List / Table */}
                {feedbacks.length === 0 ? (
                    <EmptyState
                        title="Tidak ada feedback sesuai filter"
                        description="Bagikan PIN dari section Event Siap Feedback di atas agar peserta dapat mengirim masukan anonim."
                    />
                ) : viewMode === 'cards' ? (
                    <div className="divide-y divide-border/70">
                        {feedbacks.map((item) => (
                            <article key={item.id} className="space-y-4 py-5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-medium text-ink">
                                            {item.event_title}
                                        </span>
                                        <span>·</span>
                                        <span className="tabular-nums">{item.event_date}</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                    item.is_reviewed ? 'bg-emerald-500' : 'bg-amber-500'
                                                }`}
                                            />
                                            {item.is_reviewed ? 'Sudah Dievaluasi' : 'Belum Dibahas'}
                                        </span>
                                        <span className="text-muted-foreground">{item.created_at_human}</span>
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

                                {(activeDimension === 'all' || activeDimension === 'atmosphere') && (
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

                                {(activeDimension === 'all' || activeDimension === 'critique') &&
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
                                                <span>Permohonan Doa / Prayer &amp; Care</span>
                                            </div>
                                            {item.prayer_request && (
                                                <p className="text-sm leading-relaxed text-ink">
                                                    {item.prayer_request}
                                                </p>
                                            )}
                                            <div className="flex flex-wrap gap-x-4 text-accent-foreground/80">
                                                <span>Nama: {item.contact_name || 'Anonim'}</span>
                                                <span>Kontak: {item.contact_info || '-'}</span>
                                            </div>
                                        </div>
                                    )}

                                <button
                                    type="button"
                                    disabled={togglingId === item.id}
                                    onClick={() => handleToggleReview(item.id)}
                                    className="-ml-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-primary"
                                >
                                    <CheckCircle2 className="h-4 w-4" />
                                    <span>
                                        {item.is_reviewed
                                            ? 'Tandai Belum Dibahas'
                                            : 'Tandai Sudah Dievaluasi'}
                                    </span>
                                </button>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-border text-xs font-medium text-muted-foreground">
                                    <th className="py-3 pr-4 font-medium">Acara</th>
                                    <th className="px-3 py-3 font-medium">Firman</th>
                                    <th className="px-3 py-3 font-medium">Penerimaan</th>
                                    <th className="px-3 py-3 font-medium">Saran / Doa</th>
                                    <th className="px-3 py-3 font-medium">Status</th>
                                    <th className="py-3 pl-3 text-right font-medium">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/70">
                                {feedbacks.map((item) => (
                                    <tr key={item.id} className="hover:bg-secondary/60">
                                        <td className="py-3.5 pr-4 align-top">
                                            <div className="font-medium text-ink">
                                                {item.event_title}
                                            </div>
                                            <div className="text-xs tabular-nums text-muted-foreground">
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
                                                    Doa: {item.prayer_request ?? 'Ada permintaan doa'}
                                                </div>
                                            )}
                                            {!item.suggestion_critique && !item.needs_prayer_care && (
                                                <span className="text-muted-foreground/50">-</span>
                                            )}
                                        </td>
                                        <td className="px-3 py-3.5 align-top text-xs text-muted-foreground">
                                            {item.is_reviewed ? 'Dievaluasi' : 'Belum Dibahas'}
                                        </td>
                                        <td className="py-3.5 pl-3 text-right align-top">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={togglingId === item.id}
                                                onClick={() => handleToggleReview(item.id)}
                                                className="text-xs"
                                            >
                                                {item.is_reviewed ? 'Buka Lagi' : 'Evaluasi'}
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <PaginationBar pagination={pagination} label="feedback" />
            </div>
        </AuthenticatedLayout>
    );
}
