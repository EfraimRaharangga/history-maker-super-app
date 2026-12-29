import { Head, Link, router, useForm } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
    CalendarPlus,
    ChevronRight,
    Clock,
    Lock,
    MapPin,
    Plus,
    Search,
    Settings2,
    SlidersHorizontal,
    Users,
    X,
} from 'lucide-react';
import * as React from 'react';

import { CreateActionFab } from '@/components/shared/CreateActionFab';
import { EmptyState } from '@/components/shared/EmptyState';
import { FilterSheetModal } from '@/components/shared/FilterSheetModal';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import { getFcColor } from '@/lib/fc-colors';
import type { EventSummaryItem, EventTypeItem, PaginationMeta } from '@/types';

interface EventsIndexProps {
    viewerScope: 'head' | 'wilayah' | 'rayon' | 'member';
    activeTab: 'published' | 'draft' | 'done';
    tabCounts: {
        published: number;
        draft: number;
        done: number;
    };
    events: EventSummaryItem[];
    pagination: PaginationMeta;
    wilayahOptions: Array<{
        id: string;
        code: string;
        name: string;
        region: string | null;
    }>;
    rayonOptions: Array<{
        id: string;
        wilayah_id: string | null;
        code: string;
        name: string;
        wilayah_name: string | null;
    }>;
    selectedWilayahId: string;
    selectedFamilyCareId: string;
    familyCareName: string;
    allEventTypes: EventTypeItem[];
    filterEventTypes: Array<{ value: string; label: string }>;
    filterMode: 'id' | 'name';
    canManageEvents: boolean;
    filters: {
        event_type_id: string;
        event_type_name: string;
        search: string;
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
        return { day: '--', month: 'FC' };
    }
}

function statusDotClass(status: EventSummaryItem['status']): string {
    if (status === 'published') return 'bg-emerald-500';
    if (status === 'draft') return 'bg-amber-500';
    return 'bg-muted-foreground';
}

function rsvpBadge(event: EventSummaryItem): React.ReactElement | null {
    if (event.status !== 'published' || !event.my_rsvp_response) return null;
    if (event.my_rsvp_response === 'going') {
        return <span className="font-medium text-emerald-700 dark:text-emerald-400">Hadir</span>;
    }
    return <span className="font-medium text-amber-700 dark:text-amber-400">Berhalangan</span>;
}

export default function EventsIndex({
    viewerScope,
    activeTab,
    tabCounts,
    events = [],
    pagination,
    wilayahOptions = [],
    rayonOptions = [],
    selectedWilayahId,
    selectedFamilyCareId,
    familyCareName,
    allEventTypes = [],
    filterEventTypes = [],
    filterMode,
    canManageEvents,
    filters,
}: EventsIndexProps): React.ReactElement {
    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [filterOpen, setFilterOpen] = React.useState(false);
    const [typesOpen, setTypesOpen] = React.useState(false);

    const [draftWilayah, setDraftWilayah] = React.useState(selectedWilayahId);
    const [draftRayon, setDraftRayon] = React.useState(selectedFamilyCareId);
    const [draftType, setDraftType] = React.useState(
        filterMode === 'id' ? filters.event_type_id : filters.event_type_name,
    );

    const newTypeForm = useForm({ name: '' });

    React.useEffect(() => {
        setSearchInput(filters?.search ?? '');
    }, [filters?.search]);

    const activeTypeValue =
        filterMode === 'id' ? (filters?.event_type_id ?? 'all') : (filters?.event_type_name ?? 'all');

    const openFilterSheet = (): void => {
        setDraftWilayah(selectedWilayahId);
        setDraftRayon(selectedFamilyCareId);
        setDraftType(activeTypeValue);
        setFilterOpen(true);
    };

    const navigateQuery = (overrides: {
        tab?: 'published' | 'draft' | 'done';
        wilayah_id?: string;
        family_care_id?: string;
        event_type_id?: string;
        event_type_name?: string;
        search?: string;
    }): void => {
        const nextTab = overrides.tab ?? activeTab;
        const nextWilayahId = overrides.wilayah_id ?? selectedWilayahId;
        const nextRayonId =
            overrides.wilayah_id !== undefined && overrides.family_care_id === undefined
                ? 'all'
                : (overrides.family_care_id ?? selectedFamilyCareId);
        const scopeChanged =
            overrides.wilayah_id !== undefined || overrides.family_care_id !== undefined;

        const nextTypeId = scopeChanged && overrides.event_type_id === undefined
            ? 'all'
            : (overrides.event_type_id ?? filters?.event_type_id ?? 'all');
        const nextTypeName = scopeChanged && overrides.event_type_name === undefined
            ? 'all'
            : (overrides.event_type_name ?? filters?.event_type_name ?? 'all');
        const nextSearch = overrides.search !== undefined ? overrides.search : searchInput;

        router.get(
            route('events.index'),
            {
                tab: nextTab !== 'published' ? nextTab : undefined,
                wilayah_id:
                    viewerScope === 'head' && nextWilayahId !== 'all' ? nextWilayahId : undefined,
                family_care_id:
                    (viewerScope === 'head' || viewerScope === 'wilayah') && nextRayonId !== 'all'
                        ? nextRayonId
                        : undefined,
                event_type_id: filterMode === 'id' && nextTypeId !== 'all' ? nextTypeId : undefined,
                event_type_name:
                    filterMode === 'name' && nextTypeName !== 'all' ? nextTypeName : undefined,
                search: nextSearch.trim() !== '' ? nextSearch.trim() : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const resetFilters = (): void => {
        setSearchInput('');
        setFilterOpen(false);
        router.get(
            route('events.index'),
            { tab: activeTab !== 'published' ? activeTab : undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const applyFilterSheet = (): void => {
        setFilterOpen(false);
        navigateQuery({
            wilayah_id: viewerScope === 'head' ? draftWilayah : undefined,
            family_care_id:
                viewerScope === 'head' || viewerScope === 'wilayah' ? draftRayon : undefined,
            event_type_id: filterMode === 'id' ? draftType : 'all',
            event_type_name: filterMode === 'name' ? draftType : 'all',
        });
    };

    const activeFilterChips = React.useMemo(() => {
        const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
        if (viewerScope === 'head' && selectedWilayahId !== 'all') {
            const w = wilayahOptions.find((x) => x.id === selectedWilayahId);
            chips.push({
                key: 'wilayah',
                label: w?.name ?? 'Wilayah',
                onRemove: () => navigateQuery({ wilayah_id: 'all', family_care_id: 'all' }),
            });
        }
        if ((viewerScope === 'head' || viewerScope === 'wilayah') && selectedFamilyCareId !== 'all') {
            const r = rayonOptions.find((x) => x.id === selectedFamilyCareId);
            chips.push({
                key: 'rayon',
                label: r?.name ?? 'Rayon',
                onRemove: () => navigateQuery({ family_care_id: 'all' }),
            });
        }
        if (activeTypeValue !== 'all') {
            const t = filterEventTypes.find((x) => x.value === activeTypeValue);
            chips.push({
                key: 'type',
                label: t?.label ?? 'Jenis Acara',
                onRemove: () =>
                    navigateQuery(
                        filterMode === 'id'
                            ? { event_type_id: 'all' }
                            : { event_type_name: 'all' },
                    ),
            });
        }
        return chips;
    }, [
        viewerScope,
        selectedWilayahId,
        selectedFamilyCareId,
        activeTypeValue,
        wilayahOptions,
        rayonOptions,
        filterEventTypes,
        filterMode,
    ]);

    const hasAnyFilter = activeFilterChips.length > 0 || (filters?.search ?? '') !== '';
    const isMultiRayonView =
        selectedFamilyCareId === 'all' && (viewerScope === 'head' || viewerScope === 'wilayah');

    const groupedByMonth = React.useMemo(() => {
        const groups: Array<{ label: string; items: EventSummaryItem[] }> = [];
        for (const ev of events) {
            const label = formatMonthGroup(ev.scheduled_at);
            const last = groups[groups.length - 1];
            if (last && last.label === label) {
                last.items.push(ev);
            } else {
                groups.push({ label, items: [ev] });
            }
        }
        return groups;
    }, [events]);

    const tabs: Array<{ key: 'published' | 'draft' | 'done'; label: string; count: number }> = [
        { key: 'published', label: 'Mendatang', count: tabCounts.published },
        ...(canManageEvents
            ? [{ key: 'draft' as const, label: 'Draft', count: tabCounts.draft }]
            : []),
        { key: 'done', label: 'Selesai', count: tabCounts.done },
    ];

    const handleAddType = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        newTypeForm.post(route('event-types.store'), {
            preserveScroll: true,
            onSuccess: () => newTypeForm.reset(),
        });
    };

    return (
        <AuthenticatedLayout contextLabel={familyCareName}>
            <Head title="Acara" />

            <div className="space-y-4">
                {/* 1. Compact 1-line Header */}
                <header className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h1 className="font-heading text-2xl font-semibold tracking-tight text-ink">
                            Acara
                        </h1>
                        <p className="truncate text-xs text-muted-foreground">{familyCareName}</p>
                    </div>

                    {canManageEvents && (
                        <div className="hidden shrink-0 items-center gap-2 md:flex">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setTypesOpen(true)}
                                className="h-10 rounded-lg bg-card"
                            >
                                <Settings2 className="h-4 w-4" />
                                <span>Jenis Acara</span>
                            </Button>
                            <Button
                                asChild
                                size="sm"
                                className="h-10 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                <Link href={route('events.create')}>
                                    <CalendarPlus className="h-4 w-4" />
                                    <span>Buat Acara</span>
                                </Link>
                            </Button>
                        </div>
                    )}
                </header>

                {/* 2. Lightweight Sticky Search + Single Filter Button */}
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
                                placeholder="Cari judul, lokasi, atau rayon"
                                className="h-11 w-full rounded-xl bg-secondary pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-sm"
                            />
                        </form>

                        <button
                            type="button"
                            onClick={openFilterSheet}
                            aria-label="Buka filter acara"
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

                {/* 3. Scrollable Status Tabs */}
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

                {/* 4. List (Mobile Compact Editorial Rows) & Grid (Desktop >= 768px) */}
                {events.length === 0 ? (
                    <EmptyState
                        title={
                            hasAnyFilter
                                ? 'Tidak ada acara yang cocok'
                                : activeTab === 'draft'
                                  ? 'Belum ada Draft acara'
                                  : activeTab === 'done'
                                    ? 'Belum ada acara selesai'
                                    : 'Belum ada acara mendatang'
                        }
                        description={
                            hasAnyFilter
                                ? 'Coba ubah kata kunci pencarian atau reset filter untuk melihat seluruh acara.'
                                : canManageEvents
                                  ? 'Ketuk tombol + untuk membuat jadwal Acara FC baru.'
                                  : 'Jadwal pertemuan Rayon FC akan muncul di sini.'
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
                                        {group.items.map((ev) => {
                                            const thumb = ev.poster_url ?? ev.highlight_preview_url;
                                            const box = formatDateBox(ev.scheduled_at);
                                            const rsvp = rsvpBadge(ev);

                                            return (
                                                <Link
                                                    key={ev.id}
                                                    href={route('events.show', ev.id)}
                                                    className="flex min-h-[72px] items-center gap-3 py-3 transition-colors duration-150 hover:bg-secondary/45 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                                >
                                                    {thumb ? (
                                                        <img
                                                            src={thumb}
                                                            alt={ev.title}
                                                            loading="lazy"
                                                            decoding="async"
                                                            className="h-16 w-16 shrink-0 rounded-lg object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-secondary text-center">
                                                            <span className="font-heading text-lg leading-none font-semibold tabular-nums text-primary">
                                                                {box.day}
                                                            </span>
                                                            <span className="mt-0.5 text-xs capitalize text-muted-foreground">
                                                                {box.month}
                                                            </span>
                                                        </div>
                                                    )}

                                                    <div className="min-w-0 flex-1 space-y-0.5">
                                                        <div className="line-clamp-1 text-sm font-medium text-ink">
                                                            {ev.title}
                                                        </div>
                                                        <div className="flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                                                            <span
                                                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDotClass(ev.status)}`}
                                                            />
                                                            <span className="truncate">
                                                                {ev.event_date_formatted}
                                                            </span>
                                                            {ev.status === 'done' && (
                                                                <Lock className="h-3 w-3 shrink-0 text-muted-foreground" />
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                                            <span className="truncate">
                                                                {isMultiRayonView
                                                                    ? ev.family_care_name
                                                                    : (ev.location ?? ev.event_type_name)}
                                                            </span>
                                                            {rsvp && (
                                                                <>
                                                                    <span aria-hidden="true">·</span>
                                                                    {rsvp}
                                                                </>
                                                            )}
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
                        <div className="hidden grid-cols-2 gap-5 md:grid lg:grid-cols-3">
                            {events.map((ev) => {
                                const coverSrc = ev.poster_url ?? ev.highlight_preview_url;
                                const box = formatDateBox(ev.scheduled_at);
                                const fcColor = getFcColor(ev.color_token);
                                const rsvp = rsvpBadge(ev);

                                return (
                                    <Link
                                        key={ev.id}
                                        href={route('events.show', ev.id)}
                                        className="group flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-colors duration-150 hover:bg-secondary/45"
                                    >
                                        {coverSrc ? (
                                            <div className="aspect-16/10 w-full overflow-hidden bg-secondary">
                                                <img
                                                    src={coverSrc}
                                                    alt={ev.title}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                            </div>
                                        ) : (
                                            <div className="flex aspect-16/10 w-full flex-col justify-between bg-gradient-to-br from-secondary via-accent to-secondary/90 p-4">
                                                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                                    <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                                                        <span
                                                            className={`h-2 w-2 shrink-0 rounded-full ${fcColor.dot}`}
                                                        />
                                                        <span className="truncate">
                                                            {ev.event_type_name}
                                                        </span>
                                                    </span>
                                                    <span className="font-mono tabular-nums">
                                                        {ev.family_care_code}
                                                    </span>
                                                </div>
                                                <div>
                                                    <div className="font-heading text-4xl font-semibold tracking-tight tabular-nums text-primary/90">
                                                        {box.day}
                                                    </div>
                                                    <div className="font-heading text-xs font-medium capitalize text-ink">
                                                        {formatMonthGroup(ev.scheduled_at)}
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                                            <div className="space-y-2">
                                                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                                    <span className="inline-flex items-center gap-1">
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${statusDotClass(ev.status)}`}
                                                        />
                                                        <span>{ev.status_label}</span>
                                                        {ev.status === 'done' && (
                                                            <Lock className="h-3 w-3 text-muted-foreground" />
                                                        )}
                                                    </span>
                                                    <span aria-hidden="true">·</span>
                                                    <span className="truncate">
                                                        {isMultiRayonView
                                                            ? ev.family_care_name
                                                            : ev.event_type_name}
                                                    </span>
                                                    {rsvp && (
                                                        <>
                                                            <span aria-hidden="true">·</span>
                                                            {rsvp}
                                                        </>
                                                    )}
                                                </div>

                                                <h3 className="line-clamp-2 font-heading text-base font-semibold leading-snug text-ink group-hover:text-primary">
                                                    {ev.title}
                                                </h3>

                                                <div className="space-y-1 text-xs text-muted-foreground">
                                                    <div className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                                                        <Clock className="h-3.5 w-3.5 shrink-0" />
                                                        <span>{ev.event_date_formatted}</span>
                                                    </div>
                                                    {ev.location && (
                                                        <div className="flex items-center gap-1.5">
                                                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                                                            <span className="truncate">
                                                                {ev.location}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
                                                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                                    <Users className="h-3.5 w-3.5" />
                                                    {ev.present_count} hadir
                                                </span>
                                                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </>
                )}

                <PaginationBar pagination={pagination} label="acara" />
            </div>

            {canManageEvents && (
                <CreateActionFab href={route('events.create')} ariaLabel="Buat Acara FC" />
            )}

            {/* Filter Bottom Sheet / Dialog */}
            <FilterSheetModal
                open={filterOpen}
                onOpenChange={setFilterOpen}
                title="Filter Acara"
                description="Saring daftar acara berdasarkan cakupan atau jenis acara."
                onReset={resetFilters}
                onApply={applyFilterSheet}
            >
                {viewerScope === 'head' && (
                    <div className="space-y-1.5">
                        <Label htmlFor="filter-wilayah">Wilayah FC</Label>
                        <select
                            id="filter-wilayah"
                            value={draftWilayah}
                            onChange={(e) => {
                                setDraftWilayah(e.target.value);
                                setDraftRayon('all');
                            }}
                            className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                        >
                            <option value="all">
                                Semua Wilayah ({wilayahOptions.length})
                            </option>
                            {wilayahOptions.map((w) => (
                                <option key={w.id} value={w.id}>
                                    {w.code} — {w.region ?? w.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {(viewerScope === 'head' || viewerScope === 'wilayah') && (
                    <div className="space-y-1.5">
                        <Label htmlFor="filter-rayon">Rayon FC</Label>
                        <select
                            id="filter-rayon"
                            value={draftRayon}
                            onChange={(e) => setDraftRayon(e.target.value)}
                            className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                        >
                            <option value="all">
                                Semua Rayon ({rayonOptions.length})
                            </option>
                            {rayonOptions
                                .filter(
                                    (r) =>
                                        draftWilayah === 'all' ||
                                        r.wilayah_id === draftWilayah,
                                )
                                .map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.code} — {r.name}
                                    </option>
                                ))}
                        </select>
                    </div>
                )}

                <div className="space-y-1.5">
                    <Label htmlFor="filter-type">Jenis Acara</Label>
                    <select
                        id="filter-type"
                        value={draftType}
                        onChange={(e) => setDraftType(e.target.value)}
                        className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                    >
                        <option value="all">Semua Jenis Acara</option>
                        {filterEventTypes.map((t) => (
                            <option key={t.value} value={t.value}>
                                {t.label}
                            </option>
                        ))}
                    </select>
                </div>

                {canManageEvents && (
                    <button
                        type="button"
                        onClick={() => {
                            setFilterOpen(false);
                            setTypesOpen(true);
                        }}
                        className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-primary hover:underline md:hidden"
                    >
                        <Settings2 className="h-3.5 w-3.5" />
                        <span>Kelola Jenis Acara</span>
                    </button>
                )}
            </FilterSheetModal>

            {/* Manage Event Types Modal */}
            {canManageEvents && (
                <Dialog open={typesOpen} onOpenChange={setTypesOpen}>
                    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl p-5 sm:max-w-md sm:p-6">
                        <DialogHeader>
                            <DialogTitle>Kelola Jenis Acara FC</DialogTitle>
                            <DialogDescription>
                                Tambahkan kategori pertemuan untuk memudahkan penyaringan analitik FC Anda.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleAddType} className="flex gap-2">
                            <Input
                                required
                                value={newTypeForm.data.name}
                                onChange={(e) => newTypeForm.setData('name', e.target.value)}
                                placeholder="Contoh: Doa Malam / Hangout"
                                className="text-base sm:text-sm"
                            />
                            <Button type="submit" size="sm" disabled={newTypeForm.processing}>
                                <Plus className="h-4 w-4" />
                                <span>Tambah</span>
                            </Button>
                        </form>
                        <div className="divide-y divide-border/70 border-t border-border/70">
                            {allEventTypes.map((type) => (
                                <div
                                    key={type.id}
                                    className="flex items-center justify-between py-2.5 text-sm"
                                >
                                    <div>
                                        <span className="font-medium text-ink">{type.name}</span>
                                        <span className="ml-2 font-mono text-xs tabular-nums text-muted-foreground">
                                            ({type.events_count ?? 0} acara)
                                        </span>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            router.patch(
                                                route('event-types.update', type.id),
                                                { name: type.name, is_active: !type.is_active },
                                                { preserveScroll: true },
                                            )
                                        }
                                        className="text-xs text-muted-foreground"
                                    >
                                        {type.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </DialogContent>
                </Dialog>
            )}
        </AuthenticatedLayout>
    );
}
