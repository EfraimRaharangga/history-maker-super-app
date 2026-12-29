import { Head, Link, router } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
    Briefcase,
    ChevronRight,
    Clock,
    Lock,
    MapPin,
    Search,
    SlidersHorizontal,
    Users,
    Video,
    X,
} from 'lucide-react';
import * as React from 'react';

import { CreateActionFab } from '@/components/shared/CreateActionFab';
import { EmptyState } from '@/components/shared/EmptyState';
import { FilterSheetModal } from '@/components/shared/FilterSheetModal';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { InternalMeetingSummaryItem, PaginationMeta } from '@/types';

interface InternalMeetingsIndexProps {
    contextLabel: string;
    activeTab: 'published' | 'draft' | 'done';
    tabCounts: {
        published: number;
        draft: number;
        done: number;
    };
    meetings: InternalMeetingSummaryItem[];
    pagination: PaginationMeta;
    canCreateInternalMeetings: boolean;
    scopeOptions: Array<{ value: string; label: string }>;
    filters: {
        search: string;
        scope: string;
        meeting_mode: string;
    };
}

function formatMonthGroup(iso: string): string {
    try {
        return format(parseISO(iso), 'MMMM yyyy', { locale: idLocale });
    } catch {
        return 'Jadwal';
    }
}

function formatDateBox(iso: string): { day: string; month: string } {
    try {
        const dt = parseISO(iso);
        return {
            day: format(dt, 'dd'),
            month: format(dt, 'MMM', { locale: idLocale }),
        };
    } catch {
        return { day: '--', month: 'INT' };
    }
}

function statusDotClass(status: InternalMeetingSummaryItem['status']): string {
    if (status === 'published') return 'bg-emerald-500';
    if (status === 'draft') return 'bg-amber-500';
    return 'bg-muted-foreground';
}

export default function InternalMeetingsIndex({
    contextLabel,
    activeTab,
    tabCounts,
    meetings = [],
    pagination,
    canCreateInternalMeetings,
    scopeOptions = [],
    filters,
}: InternalMeetingsIndexProps): React.ReactElement {
    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [filterOpen, setFilterOpen] = React.useState(false);
    const [draftScope, setDraftScope] = React.useState(filters?.scope ?? 'all');
    const [draftMode, setDraftMode] = React.useState(filters?.meeting_mode ?? 'all');

    React.useEffect(() => {
        setSearchInput(filters?.search ?? '');
    }, [filters?.search]);

    const openFilterSheet = (): void => {
        setDraftScope(filters?.scope ?? 'all');
        setDraftMode(filters?.meeting_mode ?? 'all');
        setFilterOpen(true);
    };

    const navigateQuery = (overrides: {
        tab?: 'published' | 'draft' | 'done';
        search?: string;
        scope?: string;
        meeting_mode?: string;
    }): void => {
        const nextTab = overrides.tab ?? activeTab;
        const nextSearch = overrides.search !== undefined ? overrides.search : searchInput;
        const nextScope = overrides.scope ?? filters?.scope ?? 'all';
        const nextMode = overrides.meeting_mode ?? filters?.meeting_mode ?? 'all';

        router.get(
            route('internal-meetings.index'),
            {
                tab: nextTab !== 'published' ? nextTab : undefined,
                search: nextSearch.trim() !== '' ? nextSearch.trim() : undefined,
                scope: nextScope !== 'all' ? nextScope : undefined,
                meeting_mode: nextMode !== 'all' ? nextMode : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const resetFilters = (): void => {
        setSearchInput('');
        setFilterOpen(false);
        router.get(
            route('internal-meetings.index'),
            { tab: activeTab !== 'published' ? activeTab : undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const activeFilterChips = React.useMemo(() => {
        const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
        if ((filters?.scope ?? 'all') !== 'all') {
            const opt = scopeOptions.find((x) => x.value === filters.scope);
            chips.push({
                key: 'scope',
                label: opt?.label ?? 'Sasaran',
                onRemove: () => navigateQuery({ scope: 'all' }),
            });
        }
        if ((filters?.meeting_mode ?? 'all') !== 'all') {
            chips.push({
                key: 'mode',
                label: filters.meeting_mode === 'online' ? 'Online' : 'Offline',
                onRemove: () => navigateQuery({ meeting_mode: 'all' }),
            });
        }
        return chips;
    }, [filters?.scope, filters?.meeting_mode, scopeOptions]);

    const hasAnyFilter = activeFilterChips.length > 0 || (filters?.search ?? '') !== '';

    const groupedByMonth = React.useMemo(() => {
        const groups: Array<{ label: string; items: InternalMeetingSummaryItem[] }> = [];
        for (const m of meetings) {
            const label = formatMonthGroup(m.scheduled_at);
            const last = groups[groups.length - 1];
            if (last && last.label === label) {
                last.items.push(m);
            } else {
                groups.push({ label, items: [m] });
            }
        }
        return groups;
    }, [meetings]);

    const tabs: Array<{ key: 'published' | 'draft' | 'done'; label: string; count: number }> = [
        { key: 'published', label: 'Mendatang', count: tabCounts.published },
        ...(canCreateInternalMeetings
            ? [{ key: 'draft' as const, label: 'Draft', count: tabCounts.draft }]
            : []),
        { key: 'done', label: 'Selesai', count: tabCounts.done },
    ];

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title="Meet Internal" />

            <div className="space-y-4">
                <header className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h1 className="font-heading text-2xl font-semibold tracking-tight text-ink">
                            Meet Internal
                        </h1>
                        <p className="truncate text-xs text-muted-foreground">{contextLabel}</p>
                    </div>

                    {canCreateInternalMeetings && (
                        <Button
                            asChild
                            size="sm"
                            className="hidden h-10 shrink-0 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 md:inline-flex"
                        >
                            <Link href={route('internal-meetings.create')}>
                                <Briefcase className="h-4 w-4" />
                                <span>Buat Meet Internal</span>
                            </Link>
                        </Button>
                    )}
                </header>

                {/* Sticky Search + Filter Button */}
                <div className="sticky top-14 z-20 -mx-4 space-y-2 bg-background/95 px-4 py-2 backdrop-blur-xs sm:mx-0 sm:px-0">
                    <div className="flex items-center gap-2">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                navigateQuery({ search: searchInput });
                            }}
                            className="relative flex-1"
                        >
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Cari judul, lokasi, atau notulensi"
                                className="h-11 w-full rounded-xl bg-secondary pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-sm"
                            />
                        </form>

                        <button
                            type="button"
                            onClick={openFilterSheet}
                            aria-label="Buka filter Meet Internal"
                            className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card text-ink transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <SlidersHorizontal className="h-4 w-4" />
                            {activeFilterChips.length > 0 && (
                                <span
                                    aria-hidden="true"
                                    className="absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-primary"
                                />
                            )}
                        </button>
                    </div>

                    {activeFilterChips.length > 0 && (
                        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                            {activeFilterChips.map((chip) => (
                                <button
                                    key={chip.key}
                                    type="button"
                                    onClick={chip.onRemove}
                                    className="inline-flex min-h-7 shrink-0 items-center gap-1 rounded-full bg-accent/70 px-2.5 text-xs font-medium text-primary hover:bg-accent"
                                >
                                    <span>{chip.label}</span>
                                    <X className="h-3 w-3" />
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="shrink-0 px-1.5 text-xs font-medium text-muted-foreground hover:text-ink"
                            >
                                Reset
                            </button>
                        </div>
                    )}
                </div>

                {/* Scrollable Status Tabs */}
                <div className="no-scrollbar flex items-center gap-6 overflow-x-auto border-b border-border/80">
                    {tabs.map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => navigateQuery({ tab: t.key })}
                            className={`-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-0.5 text-sm whitespace-nowrap tabular-nums transition-colors duration-150 ${
                                activeTab === t.key
                                    ? 'border-primary font-medium text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-ink'
                            }`}
                        >
                            {t.label} ({t.count})
                        </button>
                    ))}
                </div>

                {meetings.length === 0 ? (
                    <EmptyState
                        title={
                            hasAnyFilter
                                ? 'Tidak ada rapat yang cocok'
                                : activeTab === 'draft'
                                  ? 'Belum ada Draft Meet Internal'
                                  : activeTab === 'done'
                                    ? 'Belum ada Meet Internal selesai'
                                    : 'Belum ada Meet Internal mendatang'
                        }
                        description={
                            hasAnyFilter
                                ? 'Coba ubah pencarian atau reset filter untuk melihat seluruh rapat.'
                                : canCreateInternalMeetings
                                  ? 'Ketuk tombol + untuk menjadwalkan rapat koordinasi leader baru.'
                                  : 'Jadwal rapat leader yang mengundang Anda akan muncul di sini.'
                        }
                        action={
                            hasAnyFilter ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={resetFilters}
                                    className="h-10 rounded-lg bg-card"
                                >
                                    Reset filter
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <>
                        {/* Mobile Compact Editorial Rows (< 768px) */}
                        <div className="space-y-5 md:hidden">
                            {groupedByMonth.map((group) => (
                                <section key={group.label} className="space-y-1">
                                    <h2 className="capitalize text-xs font-medium text-muted-foreground">
                                        {group.label}
                                    </h2>
                                    <div className="divide-y divide-border/70 border-t border-b border-border/70">
                                        {group.items.map((meeting) => {
                                            const box = formatDateBox(meeting.scheduled_at);
                                            return (
                                                <Link
                                                    key={meeting.id}
                                                    href={route('internal-meetings.show', meeting.id)}
                                                    className="flex min-h-[72px] items-center gap-3 py-3 transition-colors duration-150 hover:bg-secondary/45 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                                >
                                                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-accent/55 text-center">
                                                        <span className="font-heading text-lg leading-none font-semibold tabular-nums text-primary">
                                                            {box.day}
                                                        </span>
                                                        <span className="mt-0.5 text-xs capitalize text-ink">
                                                            {box.month}
                                                        </span>
                                                    </div>

                                                    <div className="min-w-0 flex-1 space-y-0.5">
                                                        <div className="line-clamp-1 text-sm font-medium text-ink">
                                                            {meeting.title}
                                                        </div>
                                                        <div className="flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                                                            <span
                                                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDotClass(meeting.status)}`}
                                                            />
                                                            <span className="truncate">
                                                                {meeting.event_date_formatted}
                                                            </span>
                                                            {meeting.is_locked && (
                                                                <Lock className="h-3 w-3 shrink-0 text-muted-foreground" />
                                                            )}
                                                        </div>
                                                        <div className="truncate text-xs text-muted-foreground">
                                                            {meeting.scope_label} ·{' '}
                                                            {meeting.meeting_mode_label}
                                                            {meeting.location_or_link
                                                                ? ` · ${meeting.location_or_link}`
                                                                : ''}
                                                        </div>
                                                    </div>

                                                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </section>
                            ))}
                        </div>

                        {/* Desktop Editorial Grid (>= 768px) */}
                        <div className="hidden grid-cols-2 gap-4 md:grid lg:grid-cols-3">
                            {meetings.map((meeting) => (
                                <Link
                                    key={meeting.id}
                                    href={route('internal-meetings.show', meeting.id)}
                                    className="group flex h-full flex-col justify-between gap-4 rounded-xl border border-lavender/70 bg-accent/20 p-5 transition-colors duration-150 hover:bg-accent/45"
                                >
                                    <div className="space-y-2.5">
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${statusDotClass(meeting.status)}`}
                                                />
                                                <span>{meeting.status_label}</span>
                                                {meeting.is_locked && (
                                                    <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                                                )}
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span className="font-medium text-primary">
                                                {meeting.scope_label}
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span className="font-medium text-ink">
                                                {meeting.meeting_mode_label}
                                            </span>
                                        </div>

                                        <h3 className="line-clamp-2 font-heading text-base font-semibold leading-snug text-ink group-hover:text-primary">
                                            {meeting.title}
                                        </h3>

                                        <div className="space-y-1 text-xs text-muted-foreground">
                                            <div className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                                <span>{meeting.event_date_formatted}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                {meeting.meeting_mode === 'online' ? (
                                                    <Video className="h-3.5 w-3.5 shrink-0" />
                                                ) : (
                                                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                                                )}
                                                <span className="truncate">
                                                    {meeting.location_or_link ||
                                                        (meeting.meeting_mode === 'online'
                                                            ? 'Pertemuan Online'
                                                            : 'Lokasi menyusul')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 border-t border-lavender/40 pt-3 text-xs text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                                            <Users className="h-3.5 w-3.5" />
                                            <span>
                                                {meeting.status === 'draft'
                                                    ? 'Belum dipublikasikan'
                                                    : `${meeting.present_count} hadir`}
                                            </span>
                                        </span>
                                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </>
                )}

                <PaginationBar pagination={pagination} label="rapat" />
            </div>

            {canCreateInternalMeetings && (
                <CreateActionFab
                    href={route('internal-meetings.create')}
                    ariaLabel="Buat Meet Internal"
                />
            )}

            <FilterSheetModal
                open={filterOpen}
                onOpenChange={setFilterOpen}
                title="Filter Meet Internal"
                description="Saring rapat berdasarkan sasaran peserta atau format pelaksanaan."
                onReset={resetFilters}
                onApply={() => {
                    setFilterOpen(false);
                    navigateQuery({ scope: draftScope, meeting_mode: draftMode });
                }}
            >
                <div className="space-y-1.5">
                    <Label htmlFor="im-filter-scope">Sasaran Peserta</Label>
                    <select
                        id="im-filter-scope"
                        value={draftScope}
                        onChange={(e) => setDraftScope(e.target.value)}
                        className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                    >
                        <option value="all">Semua Sasaran</option>
                        {scopeOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="im-filter-mode">Format Rapat</Label>
                    <select
                        id="im-filter-mode"
                        value={draftMode}
                        onChange={(e) => setDraftMode(e.target.value)}
                        className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                    >
                        <option value="all">Semua Format</option>
                        <option value="offline">Offline</option>
                        <option value="online">Online</option>
                    </select>
                </div>
            </FilterSheetModal>
        </AuthenticatedLayout>
    );
}
