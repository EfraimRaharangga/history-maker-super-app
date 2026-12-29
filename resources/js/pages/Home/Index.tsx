import { Head, Link, router } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
    Briefcase,
    Cake,
    Calendar,
    CalendarDays,
    ClipboardCheck,
    Clock,
    Compass,
    LayoutDashboard,
    LayoutGrid,
    Lock,
    MapPin,
    MessageSquareText,
    Plus,
    Send,
    UserCircle,
    Users,
    Video,
} from 'lucide-react';
import * as React from 'react';

import { EditorialCalendar } from '@/components/calendar/EditorialCalendar';
import { HomeBannerCarousel } from '@/components/home/HomeBannerCarousel';
import { HorizontalShelf } from '@/components/home/HorizontalShelf';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { CreateActionFab, type CreateFabOption } from '@/components/shared/CreateActionFab';
import {
    ActiveFilterChips,
    type FilterChip,
    FilterSheetModal,
    FilterTriggerButton,
} from '@/components/shared/FilterSheetModal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { useAppPreferences } from '@/hooks/use-app-preferences';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import { getFcColor } from '@/lib/fc-colors';
import { partitionShortcutTiles } from '@/lib/shortcuts';
import type {
    CalendarEventItem,
    EventSummaryItem,
    HomeBannerItem,
    HomeDraftItem,
    InternalMeetingSummaryItem,
} from '@/types';

interface HomePageProps {
    viewerScope: 'head' | 'wilayah' | 'rayon' | 'member';
    roleLabel: string;
    contextLabel: string;
    banners: HomeBannerItem[];
    draftItems: HomeDraftItem[];
    publishedEvents: EventSummaryItem[];
    publishedInternalMeetings: InternalMeetingSummaryItem[];
    doneEvents: EventSummaryItem[];
    showHomeCalendar: boolean;
    calendarMonth: string;
    calendarEvents: CalendarEventItem[];
    canShowBirthdays: boolean;
    showParticipantBirthdays: boolean;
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
    canManageEvents: boolean;
    canViewInternalMeetings: boolean;
    canCreateInternalMeetings: boolean;
}

function ShelfEventCover({ event }: { event: EventSummaryItem }): React.ReactElement {
    const coverSrc = event.poster_url ?? event.highlight_preview_url;
    const fcColor = getFcColor(event.color_token);

    let dayLabel = '--';
    let monthLabel = 'FC';
    try {
        const dt = parseISO(event.scheduled_at);
        dayLabel = format(dt, 'dd');
        monthLabel = format(dt, 'MMM yyyy', { locale: idLocale });
    } catch {
        // fallback
    }

    if (coverSrc) {
        return (
            <div className="aspect-16/10 w-full overflow-hidden bg-secondary">
                <img
                    src={coverSrc}
                    alt={event.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
            </div>
        );
    }

    return (
        <div className="flex aspect-16/10 w-full flex-col justify-between bg-gradient-to-br from-secondary via-accent to-secondary/90 p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${fcColor.dot}`} />
                    <span className="truncate">{event.event_type_name}</span>
                </span>
                <span className="shrink-0 font-mono tabular-nums">{event.family_care_code}</span>
            </div>
            <div>
                <div className="font-heading text-3xl font-semibold tracking-tight tabular-nums text-primary/90">
                    {dayLabel}
                </div>
                <div className="font-heading text-xs font-medium capitalize text-ink">
                    {monthLabel}
                </div>
            </div>
        </div>
    );
}

function ShelfEventCard({ event }: { event: EventSummaryItem }): React.ReactElement {
    const isDone = event.status === 'done';

    return (
        <Link
            href={route('events.show', event.id)}
            className="group flex w-[260px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-colors duration-150 hover:bg-secondary/45 sm:w-[280px]"
        >
            <ShelfEventCover event={event} />

            <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                    isDone ? 'bg-muted-foreground' : 'bg-emerald-500'
                                }`}
                            />
                            <span>{event.status_label}</span>
                            {isDone && (
                                <Lock
                                    className="h-3 w-3 text-muted-foreground"
                                    aria-label="Terkunci permanen"
                                />
                            )}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{event.family_care_name}</span>
                    </div>

                    <h3 className="line-clamp-2 font-heading text-sm font-semibold leading-snug text-ink group-hover:text-primary">
                        {event.title}
                    </h3>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs text-muted-foreground">
                    <span className="inline-flex min-w-0 items-center gap-1 font-mono tabular-nums">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{event.event_date_formatted}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        {event.present_count}
                    </span>
                </div>
            </div>
        </Link>
    );
}

interface ShortcutTile {
    key: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    href: string;
}

export default function HomeIndex({
    viewerScope,
    roleLabel,
    contextLabel,
    banners = [],
    draftItems = [],
    publishedEvents = [],
    publishedInternalMeetings = [],
    doneEvents = [],
    showHomeCalendar,
    calendarMonth,
    calendarEvents = [],
    canShowBirthdays,
    showParticipantBirthdays,
    wilayahOptions = [],
    rayonOptions = [],
    selectedWilayahId,
    selectedFamilyCareId,
    canManageEvents,
    canViewInternalMeetings,
    canCreateInternalMeetings,
}: HomePageProps): React.ReactElement {
    const { preferences } = useAppPreferences();
    const [pendingDraft, setPendingDraft] = React.useState<HomeDraftItem | null>(null);
    const [publishingDraft, setPublishingDraft] = React.useState(false);
    const [moreShortcutsOpen, setMoreShortcutsOpen] = React.useState(false);
    const [calendarFilterOpen, setCalendarFilterOpen] = React.useState(false);
    const [draftCalWilayah, setDraftCalWilayah] = React.useState(selectedWilayahId);
    const [draftCalRayon, setDraftCalRayon] = React.useState(selectedFamilyCareId);
    const [draftCalBirthdays, setDraftCalBirthdays] = React.useState(showParticipantBirthdays);

    const openCalendarFilterSheet = (): void => {
        setDraftCalWilayah(selectedWilayahId);
        setDraftCalRayon(selectedFamilyCareId);
        setDraftCalBirthdays(showParticipantBirthdays);
        setCalendarFilterOpen(true);
    };

    const confirmPublishDraft = (): void => {
        if (!pendingDraft) return;
        setPublishingDraft(true);
        router.patch(
            pendingDraft.publish_url,
            { status: 'published' },
            {
                preserveScroll: true,
                onFinish: () => {
                    setPublishingDraft(false);
                    setPendingDraft(null);
                },
            },
        );
    };

    const navigateCalendar = (overrides: {
        calendar_month?: string;
        wilayah_id?: string;
        family_care_id?: string;
        show_participant_birthdays?: boolean;
    }): void => {
        const nextWilayahId = overrides.wilayah_id ?? selectedWilayahId;
        const nextRayonId =
            overrides.wilayah_id !== undefined && overrides.family_care_id === undefined
                ? 'all'
                : (overrides.family_care_id ?? selectedFamilyCareId);
        const nextShowPart =
            overrides.show_participant_birthdays !== undefined
                ? overrides.show_participant_birthdays
                : showParticipantBirthdays;

        router.get(
            route('home.index'),
            {
                calendar_month: overrides.calendar_month ?? calendarMonth,
                wilayah_id: nextWilayahId !== 'all' ? nextWilayahId : undefined,
                family_care_id: nextRayonId !== 'all' ? nextRayonId : undefined,
                show_participant_birthdays: nextShowPart && nextRayonId !== 'all' ? '1' : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const shortcuts = React.useMemo<ShortcutTile[]>(() => {
        if (viewerScope === 'head') {
            return [
                {
                    key: 'events',
                    label: 'Acara',
                    icon: Calendar,
                    href: route('events.index'),
                },
                {
                    key: 'internal-meetings',
                    label: 'Meet Internal',
                    icon: Briefcase,
                    href: route('internal-meetings.index'),
                },
                {
                    key: 'dashboard',
                    label: 'Dashboard',
                    icon: LayoutDashboard,
                    href: route('head.dashboard'),
                },
                {
                    key: 'calendar',
                    label: 'Kalender',
                    icon: CalendarDays,
                    href: route('calendar.index'),
                },
            ];
        }

        if (viewerScope === 'wilayah') {
            return [
                {
                    key: 'events',
                    label: 'Acara',
                    icon: Calendar,
                    href: route('events.index'),
                },
                {
                    key: 'internal-meetings',
                    label: 'Meet Internal',
                    icon: Briefcase,
                    href: route('internal-meetings.index'),
                },
                {
                    key: 'dashboard',
                    label: 'Dashboard',
                    icon: LayoutDashboard,
                    href: route('wilayah.dashboard'),
                },
                {
                    key: 'calendar',
                    label: 'Kalender',
                    icon: CalendarDays,
                    href: route('calendar.index'),
                },
            ];
        }

        if (viewerScope === 'rayon') {
            return [
                {
                    key: 'events',
                    label: 'Acara',
                    icon: Calendar,
                    href: route('events.index'),
                },
                {
                    key: 'internal-meetings',
                    label: 'Meet Internal',
                    icon: Briefcase,
                    href: route('internal-meetings.index'),
                },
                {
                    key: 'calendar',
                    label: 'Kalender',
                    icon: CalendarDays,
                    href: route('calendar.index'),
                },
                {
                    key: 'attendance',
                    label: 'Absensi',
                    icon: ClipboardCheck,
                    href: route('attendance.index'),
                },
                {
                    key: 'feedback',
                    label: 'Feedback',
                    icon: MessageSquareText,
                    href: route('feedback.data'),
                },
            ];
        }

        return [
            {
                key: 'events',
                label: 'Acara',
                icon: Calendar,
                href: route('events.index'),
            },
            {
                key: 'feedback',
                label: 'Feedback',
                icon: MessageSquareText,
                href: route('feedback.index'),
            },
            {
                key: 'visi-misi',
                label: 'Visi & Misi',
                icon: Compass,
                href: route('vision-mission.show'),
            },
            {
                key: 'profile',
                label: 'Profil',
                icon: UserCircle,
                href: route('profile.show'),
            },
        ];
    }, [viewerScope]);

    const partitionedShortcuts = React.useMemo(
        () => partitionShortcutTiles(shortcuts),
        [shortcuts],
    );

    const fabChooserOptions = React.useMemo<CreateFabOption[] | undefined>(() => {
        if (canManageEvents && canCreateInternalMeetings) {
            return [
                {
                    key: 'event',
                    label: 'Acara FC',
                    description: 'Buat jadwal pertemuan Rayon FC baru',
                    href: route('events.create'),
                    icon: 'event',
                },
                {
                    key: 'internal_meeting',
                    label: 'Meet Internal',
                    description: 'Buat rapat koordinasi leader',
                    href: route('internal-meetings.create'),
                    icon: 'internal_meeting',
                },
            ];
        }
        return undefined;
    }, [canManageEvents, canCreateInternalMeetings]);

    const showFab = canManageEvents || canCreateInternalMeetings;
    const directFabHref = !fabChooserOptions
        ? canManageEvents
            ? route('events.create')
            : route('internal-meetings.create')
        : undefined;
    const directFabLabel = canManageEvents ? 'Buat Acara FC' : 'Buat Meet Internal';

    const calendarFilterChips = React.useMemo<FilterChip[]>(() => {
        const chips: FilterChip[] = [];
        if (selectedWilayahId !== 'all') {
            const w = wilayahOptions.find((item) => item.id === selectedWilayahId);
            chips.push({
                key: 'wilayah_id',
                label: w ? `${w.code} · ${w.region ?? w.name}` : 'Wilayah terpilih',
                onRemove: () => navigateCalendar({ wilayah_id: 'all', family_care_id: 'all' }),
            });
        }
        if (selectedFamilyCareId !== 'all') {
            const r = rayonOptions.find((item) => item.id === selectedFamilyCareId);
            chips.push({
                key: 'family_care_id',
                label: r ? `${r.code} · ${r.name}` : 'Rayon terpilih',
                onRemove: () =>
                    navigateCalendar({ family_care_id: 'all', show_participant_birthdays: false }),
            });
        }
        if (canShowBirthdays && showParticipantBirthdays) {
            chips.push({
                key: 'birthdays',
                label: 'Ulang tahun Participant',
                onRemove: () => navigateCalendar({ show_participant_birthdays: false }),
            });
        }
        return chips;
    }, [
        selectedWilayahId,
        selectedFamilyCareId,
        wilayahOptions,
        rayonOptions,
        canShowBirthdays,
        showParticipantBirthdays,
    ]);

    const resetCalendarFilters = (): void => {
        setCalendarFilterOpen(false);
        navigateCalendar({
            wilayah_id: 'all',
            family_care_id: 'all',
            show_participant_birthdays: false,
        });
    };

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title="Home" />

            <div className="space-y-6 sm:space-y-8">
                {/* 1. Single compact context line */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <div className="inline-flex min-w-0 items-center gap-1.5">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        <span className="truncate">
                            <span className="font-medium text-ink">{roleLabel}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{contextLabel}</span>
                        </span>
                    </div>
                </div>

                {/* 2. Banner Carousel (auto-collapses if disabled or no active banners) */}
                {preferences.showHomeBanner && banners.length > 0 && (
                    <HomeBannerCarousel banners={banners} />
                )}

                {/* 3. Shortcut Icon Grid (Max 8 Slots: 7 + Lainnya if > 8) */}
                <nav aria-label="Pintasan cepat" className="grid grid-cols-4 gap-2 sm:gap-4">
                    {partitionedShortcuts.visible.map((tile) => (
                        <Link
                            key={tile.key}
                            href={tile.href}
                            className="group flex min-h-11 flex-col items-center justify-start gap-1.5 rounded-xl py-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary transition-colors duration-150 group-hover:bg-accent/70 sm:h-13 sm:w-13">
                                <tile.icon className="h-5 w-5" />
                            </span>
                            <span className="line-clamp-1 text-center text-xs font-medium text-ink">
                                {tile.label}
                            </span>
                        </Link>
                    ))}
                    {partitionedShortcuts.hasOverflow && (
                        <button
                            type="button"
                            onClick={() => setMoreShortcutsOpen(true)}
                            aria-haspopup="dialog"
                            aria-expanded={moreShortcutsOpen}
                            className="group flex min-h-11 flex-col items-center justify-start gap-1.5 rounded-xl py-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary transition-colors duration-150 group-hover:bg-accent/70 sm:h-13 sm:w-13">
                                <LayoutGrid className="h-5 w-5" />
                            </span>
                            <span className="line-clamp-1 text-center text-xs font-medium text-ink">
                                Lainnya
                            </span>
                        </button>
                    )}
                </nav>

                {/* 4. Head Depart FC Inline Calendar */}
                {showHomeCalendar && preferences.showHomeCalendar && (
                    <section className="space-y-3 border-t border-border/80 pt-6">
                        <ActiveFilterChips
                            chips={calendarFilterChips}
                            onResetAll={resetCalendarFilters}
                        />
                        <EditorialCalendar
                            month={calendarMonth}
                            items={calendarEvents}
                            showFcPrefix={selectedFamilyCareId === 'all'}
                            onMonthChange={(nextMonth) =>
                                navigateCalendar({ calendar_month: nextMonth })
                            }
                            headerExtra={
                                <FilterTriggerButton
                                    activeCount={calendarFilterChips.length}
                                    onClick={openCalendarFilterSheet}
                                    ariaLabel="Buka filter kalender"
                                />
                            }
                        />

                        <FilterSheetModal
                            open={calendarFilterOpen}
                            onOpenChange={setCalendarFilterOpen}
                            title="Filter Kalender"
                            description="Saring tampilan kalender berdasarkan wilayah, rayon, atau ulang tahun."
                            onReset={resetCalendarFilters}
                            onApply={() => {
                                setCalendarFilterOpen(false);
                                navigateCalendar({
                                    wilayah_id: draftCalWilayah,
                                    family_care_id: draftCalRayon,
                                    show_participant_birthdays: draftCalBirthdays,
                                });
                            }}
                        >
                            <div className="space-y-1.5">
                                <Label htmlFor="home-cal-wilayah">Wilayah FC</Label>
                                <select
                                    id="home-cal-wilayah"
                                    value={draftCalWilayah}
                                    onChange={(e) => {
                                        setDraftCalWilayah(e.target.value);
                                        setDraftCalRayon('all');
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

                            <div className="space-y-1.5">
                                <Label htmlFor="home-cal-rayon">Rayon FC</Label>
                                <select
                                    id="home-cal-rayon"
                                    value={draftCalRayon}
                                    onChange={(e) => setDraftCalRayon(e.target.value)}
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                >
                                    <option value="all">
                                        Semua Rayon ({rayonOptions.length})
                                    </option>
                                    {rayonOptions
                                        .filter(
                                            (r) =>
                                                draftCalWilayah === 'all' ||
                                                r.wilayah_id === draftCalWilayah,
                                        )
                                        .map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.code} — {r.name}
                                            </option>
                                        ))}
                                </select>
                            </div>

                            {canShowBirthdays && (
                                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg bg-secondary px-3 py-2 text-sm text-foreground">
                                    <Checkbox
                                        checked={draftCalBirthdays}
                                        onCheckedChange={(checked) =>
                                            setDraftCalBirthdays(Boolean(checked))
                                        }
                                    />
                                    <Cake className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                                    <span>Ulang tahun Participant</span>
                                </label>
                            )}
                        </FilterSheetModal>
                    </section>
                )}

                {/* 5. Compact Draft Strip */}
                {draftItems.length > 0 && (
                    <section
                        aria-label="Daftar Draft"
                        className="rounded-xl border border-amber-200/80 bg-secondary/75 p-4 dark:border-amber-700/50"
                    >
                        <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-ink">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            <span className="tabular-nums">Draft ({draftItems.length})</span>
                        </div>

                        <div className="divide-y divide-border/70">
                            {draftItems.map((draft) => (
                                <div
                                    key={`${draft.kind}-${draft.id}`}
                                    className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                                >
                                    <Link
                                        href={draft.detail_url}
                                        className="min-w-0 flex-1 rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        <div className="truncate text-sm font-medium text-ink hover:text-primary">
                                            {draft.title}
                                        </div>
                                        <div className="truncate text-xs tabular-nums text-muted-foreground">
                                            {draft.meta_label} · {draft.date_formatted}
                                        </div>
                                    </Link>

                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => setPendingDraft(draft)}
                                        className="h-10 shrink-0 rounded-lg bg-primary px-3 text-xs text-primary-foreground hover:bg-primary/90 sm:h-8"
                                    >
                                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Publish</span>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* 6. Horizontal Shelves */}
                <HorizontalShelf title="Acara Published" seeAllHref={route('events.index')}>
                    {publishedEvents.length === 0 ? (
                        <div className="flex min-h-28 w-full items-center justify-center rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center text-xs text-muted-foreground">
                            Belum ada acara berstatus Published saat ini.
                        </div>
                    ) : (
                        publishedEvents.map((ev) => <ShelfEventCard key={ev.id} event={ev} />)
                    )}
                </HorizontalShelf>

                {canViewInternalMeetings && publishedInternalMeetings.length > 0 && (
                    <HorizontalShelf
                        title="Meet Internal"
                        seeAllHref={route('internal-meetings.index')}
                        action={
                            canCreateInternalMeetings ? (
                                <Link
                                    href={route('internal-meetings.create')}
                                    className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg bg-secondary px-2.5 text-xs font-medium text-primary transition-colors hover:bg-accent/70"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">Buat Meet Internal</span>
                                    <span className="sm:hidden">Buat</span>
                                </Link>
                            ) : undefined
                        }
                    >
                        {publishedInternalMeetings.map((meeting) => (
                            <Link
                                key={meeting.id}
                                href={route('internal-meetings.show', meeting.id)}
                                className="group flex w-[260px] shrink-0 snap-start flex-col justify-between gap-3 rounded-xl border border-lavender/70 bg-accent/30 p-4 transition-colors duration-150 hover:bg-accent/55 sm:w-[280px]"
                            >
                                <div className="space-y-2">
                                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                        <span className="inline-flex items-center gap-1 font-medium text-primary">
                                            <Briefcase className="h-3.5 w-3.5 shrink-0" />
                                            <span>Meet Internal</span>
                                        </span>
                                        <span aria-hidden="true" className="text-muted-foreground">
                                            ·
                                        </span>
                                        <span className="font-medium text-ink">
                                            {meeting.meeting_mode_label}
                                        </span>
                                    </div>

                                    <h3 className="line-clamp-2 font-heading text-sm font-semibold leading-snug text-ink group-hover:text-primary">
                                        {meeting.title}
                                    </h3>

                                    <p className="truncate text-xs text-muted-foreground">
                                        {meeting.scope_label}
                                        {meeting.wilayah_name ? ` · ${meeting.wilayah_name}` : ''}
                                    </p>
                                </div>

                                <div className="space-y-1 border-t border-lavender/40 pt-2.5 text-xs text-muted-foreground">
                                    <div className="inline-flex items-center gap-1 font-mono tabular-nums">
                                        <Clock className="h-3.5 w-3.5 shrink-0" />
                                        <span className="truncate">{meeting.event_date_formatted}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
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
                            </Link>
                        ))}
                    </HorizontalShelf>
                )}

                <HorizontalShelf
                    title="Acara Done"
                    seeAllHref={route('events.index', { tab: 'done' })}
                >
                    {doneEvents.length === 0 ? (
                        <div className="flex min-h-28 w-full items-center justify-center rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center text-xs text-muted-foreground">
                            Belum ada acara yang sudah selesai.
                        </div>
                    ) : (
                        doneEvents.map((ev) => <ShelfEventCard key={ev.id} event={ev} />)
                    )}
                </HorizontalShelf>
            </div>

            {showFab && (
                <CreateActionFab
                    href={directFabHref}
                    ariaLabel={fabChooserOptions ? 'Buat Acara atau Meet Internal' : directFabLabel}
                    chooserOptions={fabChooserOptions}
                />
            )}

            {partitionedShortcuts.hasOverflow && (
                <Sheet open={moreShortcutsOpen} onOpenChange={setMoreShortcutsOpen}>
                    <SheetContent side="bottom" className="px-5 pt-5 pb-6 sm:mx-auto sm:max-w-lg sm:rounded-t-2xl">
                        <SheetHeader className="text-left">
                            <SheetTitle>Pintasan Lainnya</SheetTitle>
                            <SheetDescription>
                                Akses cepat ke menu tambahan sesuai peran Anda.
                            </SheetDescription>
                        </SheetHeader>
                        <div className="mt-4 divide-y divide-border/70 border-y border-border/70">
                            {partitionedShortcuts.overflow.map((tile) => (
                                <Link
                                    key={tile.key}
                                    href={tile.href}
                                    onClick={() => setMoreShortcutsOpen(false)}
                                    className="flex min-h-12 w-full items-center gap-3 px-2 py-3 text-sm font-medium text-ink transition-colors duration-150 hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                                        <tile.icon className="h-4 w-4" />
                                    </span>
                                    <span className="truncate">{tile.label}</span>
                                </Link>
                            ))}
                        </div>
                    </SheetContent>
                </Sheet>
            )}

            <ConfirmDialog
                open={pendingDraft !== null}
                onOpenChange={(open) => !open && setPendingDraft(null)}
                title={
                    pendingDraft?.kind === 'internal_meeting'
                        ? 'Publikasikan Meet Internal Ini?'
                        : 'Publikasikan Acara Ini?'
                }
                description={
                    pendingDraft?.kind === 'internal_meeting'
                        ? `Rapat "${pendingDraft.title}" akan terlihat oleh peserta leader sesuai sasaran undangan.`
                        : `Acara "${pendingDraft?.title ?? ''}" akan berubah menjadi Published dan terlihat oleh seluruh Member FC.`
                }
                confirmLabel="Ya, Publish"
                processing={publishingDraft}
                onConfirm={confirmPublishDraft}
            />
        </AuthenticatedLayout>
    );
}
