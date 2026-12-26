import { Head, Link, router, useForm } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
    ArrowRight,
    BookOpen,
    Cake,
    CalendarPlus,
    Clock,
    Image as ImageIcon,
    MapPin,
    Plus,
    Search,
    Settings2,
    Users,
} from 'lucide-react';
import * as React from 'react';

import { EditorialCalendar } from '@/components/calendar/EditorialCalendar';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import type { CalendarEventItem, EventSummaryItem, EventTypeItem, PaginationMeta } from '@/types';

interface EventsIndexProps {
    viewerScope: 'head' | 'wilayah' | 'rayon' | 'member';
    showCalendar: boolean;
    canShowBirthdays: boolean;
    showParticipantBirthdays: boolean;
    calendarMonth: string;
    calendarEvents: CalendarEventItem[];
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
    managedFamilyCareName: string | null;
    upcomingEvents: EventSummaryItem[];
    doneEvents: EventSummaryItem[];
    donePagination?: PaginationMeta;
    activeEventTypes: EventTypeItem[];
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

function getLocalMinDateTime(): string {
    const now = new Date();
    now.setSeconds(0, 0);
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function statusDotColor(status: EventSummaryItem['status']): string {
    if (status === 'published') return 'bg-emerald-500';
    if (status === 'draft') return 'bg-amber-500';
    return 'bg-muted-foreground';
}

function EventEditorialCover({
    event,
    variant,
}: {
    event: EventSummaryItem;
    variant: 'featured' | 'card';
}): React.ReactElement {
    const coverSrc = event.poster_url ?? event.highlight_preview_url;
    const fcColor = getFcColor(event.color_token);

    let dayLabel = '--';
    let monthLabel = 'FC';
    try {
        const dt = parseISO(event.scheduled_at);
        dayLabel = format(dt, 'dd');
        monthLabel = format(dt, 'MMMM yyyy', { locale: idLocale });
    } catch {
        // keep fallback labels
    }

    if (coverSrc) {
        return (
            <div
                className={`relative overflow-hidden bg-secondary ${
                    variant === 'featured'
                        ? 'aspect-16/10 w-full rounded-xl lg:aspect-auto lg:h-full lg:min-h-72 lg:rounded-r-none'
                        : 'aspect-16/10 w-full rounded-t-xl'
                }`}
            >
                <img
                    src={coverSrc}
                    alt={event.title}
                    loading={variant === 'card' ? 'lazy' : 'eager'}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                />
            </div>
        );
    }

    return (
        <div
            className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#F7EFE5] via-[#F4ECF8] to-[#EDE2F2] p-5 ${
                variant === 'featured'
                    ? 'aspect-16/10 w-full rounded-xl lg:aspect-auto lg:h-full lg:min-h-72 lg:rounded-r-none lg:p-7'
                    : 'aspect-16/10 w-full rounded-t-xl'
            }`}
        >
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${fcColor.dot}`} />
                    <span>{event.event_type_name}</span>
                </span>
                <span className="font-mono tabular-nums">{event.family_care_code}</span>
            </div>

            <div className="space-y-0.5">
                <div
                    className={`font-heading font-semibold tracking-tight tabular-nums text-primary/90 ${
                        variant === 'featured' ? 'text-5xl sm:text-6xl' : 'text-4xl'
                    }`}
                >
                    {dayLabel}
                </div>
                <div className="font-heading text-sm font-medium capitalize text-ink">
                    {monthLabel}
                </div>
            </div>
        </div>
    );
}

export default function EventsIndex({
    viewerScope,
    showCalendar,
    canShowBirthdays,
    showParticipantBirthdays,
    calendarMonth,
    calendarEvents = [],
    wilayahOptions = [],
    rayonOptions = [],
    selectedWilayahId,
    selectedFamilyCareId,
    familyCareName,
    managedFamilyCareName,
    upcomingEvents = [],
    doneEvents = [],
    donePagination,
    activeEventTypes = [],
    allEventTypes = [],
    filterEventTypes = [],
    filterMode,
    canManageEvents,
    filters,
}: EventsIndexProps): React.ReactElement {
    const [tab, setTab] = React.useState<'upcoming' | 'done'>('upcoming');
    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [createOpen, setCreateOpen] = React.useState(false);
    const [typesOpen, setTypesOpen] = React.useState(false);
    const minDateTime = React.useMemo(() => getLocalMinDateTime(), []);

    React.useEffect(() => {
        setSearchInput(filters?.search ?? '');
    }, [filters?.search]);

    const createForm = useForm({
        title: '',
        event_type_id: activeEventTypes[0]?.id ?? '',
        status: 'published',
        scheduled_at: '',
        duration_minutes: 90,
        location: '',
        description: '',
        gdrive_archive_url: '',
        poster: null as File | null,
    });

    const newTypeForm = useForm({ name: '' });

    const displayedEvents = tab === 'upcoming' ? upcomingEvents : doneEvents;
    const featuredEvent = displayedEvents[0] ?? null;
    const restEvents = displayedEvents.slice(1);
    const isMultiRayonView = selectedFamilyCareId === 'all' && (viewerScope === 'head' || viewerScope === 'wilayah');

    const navigateQuery = (overrides: {
        calendar_month?: string;
        wilayah_id?: string;
        family_care_id?: string;
        show_participant_birthdays?: boolean;
        event_type_id?: string;
        event_type_name?: string;
        search?: string;
    }): void => {
        const nextWilayahId = overrides.wilayah_id ?? selectedWilayahId;
        const nextRayonId =
            overrides.wilayah_id !== undefined && overrides.family_care_id === undefined
                ? 'all'
                : (overrides.family_care_id ?? selectedFamilyCareId);
        const scopeChanged =
            overrides.wilayah_id !== undefined || overrides.family_care_id !== undefined;

        const nextShowPart =
            overrides.show_participant_birthdays !== undefined
                ? overrides.show_participant_birthdays
                : showParticipantBirthdays;

        const nextTypeId = scopeChanged
            ? 'all'
            : (overrides.event_type_id ?? filters?.event_type_id ?? 'all');
        const nextTypeName = scopeChanged
            ? 'all'
            : (overrides.event_type_name ?? filters?.event_type_name ?? 'all');
        const nextSearch = overrides.search !== undefined ? overrides.search : searchInput;

        router.get(
            route('events.index'),
            {
                calendar_month: showCalendar
                    ? (overrides.calendar_month ?? calendarMonth)
                    : undefined,
                wilayah_id:
                    viewerScope === 'head' && nextWilayahId !== 'all' ? nextWilayahId : undefined,
                family_care_id:
                    (viewerScope === 'head' || viewerScope === 'wilayah') && nextRayonId !== 'all'
                        ? nextRayonId
                        : undefined,
                show_participant_birthdays: nextShowPart && nextRayonId !== 'all' ? '1' : undefined,
                event_type_id: filterMode === 'id' && nextTypeId !== 'all' ? nextTypeId : undefined,
                event_type_name:
                    filterMode === 'name' && nextTypeName !== 'all' ? nextTypeName : undefined,
                search: nextSearch.trim() !== '' ? nextSearch.trim() : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleCreateEvent = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        createForm.post(route('events.store'), {
            forceFormData: true,
            onSuccess: () => {
                setCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const handleAddType = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        newTypeForm.post(route('event-types.store'), {
            preserveScroll: true,
            onSuccess: () => newTypeForm.reset(),
        });
    };

    const activeFilterValue =
        filterMode === 'id' ? filters?.event_type_id ?? 'all' : filters?.event_type_name ?? 'all';

    const headerTitle = viewerScope === 'member' ? 'Cerita & Acara Rayon' : 'Kalender & Acara FC';
    const headerDescription =
        viewerScope === 'member'
            ? 'Ikuti jadwal pertemuan, catatan renungan, dan momen kebersamaan terbaru rayon Anda'
            : viewerScope === 'head'
              ? 'Satu kalender terpadu untuk seluruh wilayah dan rayon FC History Maker Semarang'
              : viewerScope === 'wilayah'
                ? 'Pantau jadwal seluruh rayon di wilayah Anda dalam satu kalender dan jurnal acara'
                : 'Kelola kalender pertemuan, ulang tahun rayon, absensi, PIN feedback, dan dokumentasi';

    return (
        <AuthenticatedLayout contextLabel={familyCareName}>
            <Head title={viewerScope === 'member' ? 'Acara FC' : 'Kalender & Acara FC'} />

            <div className="space-y-10">
                <PageHeader
                    eyebrow={familyCareName}
                    title={headerTitle}
                    description={headerDescription}
                    actions={
                        canManageEvents ? (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setTypesOpen(true)}
                                    className="h-11 w-full rounded-lg bg-card sm:h-10 sm:w-auto"
                                >
                                    <Settings2 className="h-4 w-4" />
                                    <span>Jenis Acara</span>
                                </Button>
                                <Button
                                    type="button"
                                    onClick={() => setCreateOpen(true)}
                                    className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-[#6534C4] sm:h-10 sm:w-auto"
                                >
                                    <CalendarPlus className="h-4 w-4" />
                                    <span>Buat Acara</span>
                                </Button>
                            </>
                        ) : undefined
                    }
                />

                {/* 1. Unified Dynamic Calendar (Head, Leader Wilayah, Leader Rayon only — hidden for Member FC) */}
                {showCalendar && (
                    <section className="space-y-4">
                        <EditorialCalendar
                            month={calendarMonth}
                            items={calendarEvents}
                            showFcPrefix={isMultiRayonView}
                            onMonthChange={(nextMonth) =>
                                navigateQuery({ calendar_month: nextMonth })
                            }
                            headerExtra={
                                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                                    {viewerScope === 'head' && (
                                        <select
                                            aria-label="Filter kalender per Wilayah"
                                            value={selectedWilayahId}
                                            onChange={(e) =>
                                                navigateQuery({ wilayah_id: e.target.value })
                                            }
                                            className="h-11 w-full rounded-lg bg-secondary px-3 text-base font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:w-auto sm:text-sm"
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
                                    )}

                                    {(viewerScope === 'head' || viewerScope === 'wilayah') && (
                                        <select
                                            aria-label="Filter kalender per Rayon"
                                            value={selectedFamilyCareId}
                                            onChange={(e) =>
                                                navigateQuery({ family_care_id: e.target.value })
                                            }
                                            className="h-11 w-full rounded-lg bg-secondary px-3 text-base font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:w-auto sm:text-sm"
                                        >
                                            <option value="all">
                                                Semua Rayon ({rayonOptions.length})
                                            </option>
                                            {rayonOptions.map((r) => (
                                                <option key={r.id} value={r.id}>
                                                    {r.code} — {r.name}
                                                </option>
                                            ))}
                                        </select>
                                    )}

                                    {canShowBirthdays && (
                                        <label className="inline-flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg bg-secondary px-3 py-2 text-xs text-foreground sm:min-h-10 sm:w-auto">
                                            <Checkbox
                                                checked={showParticipantBirthdays}
                                                onCheckedChange={(checked) =>
                                                    navigateQuery({
                                                        show_participant_birthdays: Boolean(checked),
                                                    })
                                                }
                                            />
                                            <Cake className="h-4 w-4 shrink-0 text-amber-600" />
                                            <span>Tampilkan ulang tahun Participant</span>
                                        </label>
                                    )}
                                </div>
                            }
                        />
                    </section>
                )}

                {/* 2. Tabs + Filter Bar */}
                <section className={`space-y-5 ${showCalendar ? 'border-t border-border/80 pt-8' : ''}`}>
                    <div className="no-scrollbar flex items-center gap-6 overflow-x-auto border-b border-border/80">
                        <button
                            type="button"
                            onClick={() => setTab('upcoming')}
                            className={`-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-0.5 text-sm whitespace-nowrap tabular-nums transition-colors duration-150 ${
                                tab === 'upcoming'
                                    ? 'border-primary font-medium text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-ink'
                            }`}
                        >
                            Akan Datang ({upcomingEvents.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('done')}
                            className={`-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-0.5 text-sm whitespace-nowrap tabular-nums transition-colors duration-150 ${
                                tab === 'done'
                                    ? 'border-primary font-medium text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-ink'
                            }`}
                        >
                            Acara yang Sudah Selesai ({donePagination?.total ?? doneEvents.length})
                        </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
                        <select
                            aria-label="Filter jenis acara"
                            value={activeFilterValue}
                            onChange={(e) =>
                                navigateQuery(
                                    filterMode === 'id'
                                        ? { event_type_id: e.target.value }
                                        : { event_type_name: e.target.value },
                                )
                            }
                            className="h-11 w-full rounded-lg bg-secondary px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:w-auto sm:text-sm"
                        >
                            <option value="all">Semua Jenis Acara</option>
                            {filterEventTypes.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                navigateQuery({ search: searchInput });
                            }}
                            className="flex w-full items-center gap-2 sm:w-72"
                        >
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Cari judul, lokasi, atau rayon"
                                    className="h-11 w-full rounded-lg bg-secondary pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                />
                            </div>
                        </form>
                    </div>

                    {/* 3. Magazine / Blog-Style Events Feed */}
                    {featuredEvent === null ? (
                        <EmptyState
                            title={
                                tab === 'upcoming'
                                    ? 'Belum ada acara terjadwal'
                                    : 'Belum ada acara yang sudah selesai'
                            }
                            description={
                                canManageEvents
                                    ? 'Buat jadwal pertemuan Rayon FC baru untuk mulai mencatat kehadiran dan mengumpulkan masukan anonim.'
                                    : 'Jadwal pertemuan, renungan, dan momen kebersamaan terbaru akan muncul di sini.'
                            }
                        />
                    ) : (
                        <div className="space-y-8">
                            {/* Featured Editorial Story */}
                            <Link
                                href={route('events.show', featuredEvent.id)}
                                className="group grid grid-cols-1 overflow-hidden rounded-xl border border-border/80 bg-secondary/55 transition-colors duration-150 hover:bg-secondary/85 lg:grid-cols-12"
                            >
                                <div className="lg:col-span-6">
                                    <EventEditorialCover
                                        event={featuredEvent}
                                        variant="featured"
                                    />
                                </div>

                                <div className="flex flex-col justify-between gap-5 p-5 sm:p-7 lg:col-span-6">
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${statusDotColor(featuredEvent.status)}`}
                                                />
                                                <span>{featuredEvent.status_label}</span>
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span>{featuredEvent.event_type_name}</span>
                                            {isMultiRayonView && (
                                                <>
                                                    <span aria-hidden="true">·</span>
                                                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${getFcColor(featuredEvent.color_token).dot}`}
                                                        />
                                                        {featuredEvent.family_care_name}
                                                    </span>
                                                </>
                                            )}
                                            {featuredEvent.can_manage_event &&
                                                featuredEvent.is_pin_active &&
                                                featuredEvent.feedback_pin && (
                                                    <>
                                                        <span aria-hidden="true">·</span>
                                                        <span className="font-mono font-semibold tabular-nums text-primary">
                                                            PIN {featuredEvent.feedback_pin}
                                                        </span>
                                                    </>
                                                )}
                                        </div>

                                        <h2 className="font-heading text-xl font-semibold tracking-tight text-ink group-hover:text-primary sm:text-2xl">
                                            {featuredEvent.title}
                                        </h2>

                                        {featuredEvent.devotion_title && (
                                            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                                                <BookOpen className="h-4 w-4 shrink-0" />
                                                <span>{featuredEvent.devotion_title}</span>
                                            </p>
                                        )}

                                        {featuredEvent.excerpt && (
                                            <p className="line-clamp-3 text-sm leading-relaxed text-foreground">
                                                {featuredEvent.excerpt}
                                            </p>
                                        )}

                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                                                <Clock className="h-4 w-4 shrink-0" />
                                                {featuredEvent.event_date_formatted}
                                            </span>
                                            {featuredEvent.location && (
                                                <span className="inline-flex items-center gap-1.5">
                                                    <MapPin className="h-4 w-4 shrink-0" />
                                                    {featuredEvent.location}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
                                        <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-muted-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Users className="h-4 w-4" />
                                                {featuredEvent.present_count} hadir
                                            </span>
                                            {featuredEvent.photos_count > 0 && (
                                                <span className="inline-flex items-center gap-1.5">
                                                    <ImageIcon className="h-4 w-4" />
                                                    {featuredEvent.photos_count} foto
                                                </span>
                                            )}
                                            {featuredEvent.can_manage_event &&
                                                featuredEvent.feedbacks_count > 0 && (
                                                    <span>
                                                        {featuredEvent.feedbacks_count} masukan
                                                    </span>
                                                )}
                                        </div>

                                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                                            <span>
                                                {featuredEvent.can_manage_event
                                                    ? 'Kelola Acara'
                                                    : 'Baca Selengkapnya'}
                                            </span>
                                            <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                                        </span>
                                    </div>
                                </div>
                            </Link>

                            {/* Responsive Blog Article Grid */}
                            {restEvents.length > 0 && (
                                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                    {restEvents.map((ev) => (
                                        <Link
                                            key={ev.id}
                                            href={route('events.show', ev.id)}
                                            className="group flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-colors duration-150 hover:bg-secondary/45"
                                        >
                                            <EventEditorialCover event={ev} variant="card" />

                                            <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                                                <div className="space-y-2.5">
                                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <span
                                                                className={`h-1.5 w-1.5 rounded-full ${statusDotColor(ev.status)}`}
                                                            />
                                                            <span>{ev.status_label}</span>
                                                        </span>
                                                        <span aria-hidden="true">·</span>
                                                        <span className="truncate">
                                                            {ev.event_type_name}
                                                        </span>
                                                        {ev.can_manage_event &&
                                                            ev.is_pin_active &&
                                                            ev.feedback_pin && (
                                                                <>
                                                                    <span aria-hidden="true">
                                                                        ·
                                                                    </span>
                                                                    <span className="font-mono font-semibold tabular-nums text-primary">
                                                                        PIN {ev.feedback_pin}
                                                                    </span>
                                                                </>
                                                            )}
                                                    </div>

                                                    <h3 className="line-clamp-2 font-heading text-base font-semibold leading-snug text-ink group-hover:text-primary">
                                                        {ev.title}
                                                    </h3>

                                                    {ev.excerpt ? (
                                                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                                            {ev.excerpt}
                                                        </p>
                                                    ) : ev.devotion_title ? (
                                                        <p className="line-clamp-1 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                                                            <BookOpen className="h-3.5 w-3.5 shrink-0" />
                                                            <span>{ev.devotion_title}</span>
                                                        </p>
                                                    ) : null}

                                                    <div className="space-y-1 pt-0.5 text-xs text-muted-foreground">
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

                                                <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                                                    <div className="flex min-w-0 items-center gap-3 font-mono tabular-nums">
                                                        {isMultiRayonView && (
                                                            <span className="inline-flex items-center gap-1 truncate font-sans text-xs text-ink">
                                                                <span
                                                                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${getFcColor(ev.color_token).dot}`}
                                                                />
                                                                {ev.family_care_code}
                                                            </span>
                                                        )}
                                                        <span className="inline-flex items-center gap-1">
                                                            <Users className="h-3.5 w-3.5" />
                                                            {ev.present_count}
                                                        </span>
                                                        {ev.photos_count > 0 && (
                                                            <span className="inline-flex items-center gap-1">
                                                                <ImageIcon className="h-3.5 w-3.5" />
                                                                {ev.photos_count}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary" />
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {tab === 'done' && (
                        <PaginationBar pagination={donePagination} label="acara" />
                    )}
                </section>
            </div>

            {/* Create Event Modal */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl p-5 sm:max-w-lg sm:p-6">
                    <DialogHeader>
                        <DialogTitle>Buat Acara FC Baru</DialogTitle>
                        <DialogDescription>
                            {managedFamilyCareName ? `Untuk ${managedFamilyCareName}. ` : ''}
                            Jadwal acara baru tidak boleh di masa lalu. Status Published membuka absensi dan PIN feedback anonim 4-digit.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateEvent} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="ev-title">Judul Pertemuan / Acara</Label>
                            <Input
                                id="ev-title"
                                required
                                value={createForm.data.title}
                                onChange={(e) => createForm.setData('title', e.target.value)}
                                placeholder="Contoh: Regular FC — Bertumbuh dalam Kasih"
                                className="text-base sm:text-sm"
                            />
                            <InputError message={createForm.errors.title} />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="ev-type">Jenis Acara</Label>
                                <select
                                    id="ev-type"
                                    required
                                    value={createForm.data.event_type_id}
                                    onChange={(e) =>
                                        createForm.setData('event_type_id', e.target.value)
                                    }
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground sm:h-10 sm:text-sm"
                                >
                                    {activeEventTypes.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.name}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={createForm.errors.event_type_id} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ev-status">Status</Label>
                                <select
                                    id="ev-status"
                                    value={createForm.data.status}
                                    onChange={(e) => createForm.setData('status', e.target.value)}
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground sm:h-10 sm:text-sm"
                                >
                                    <option value="published">Published</option>
                                    <option value="draft">Draft</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="ev-date">Tanggal &amp; Jam</Label>
                                <Input
                                    id="ev-date"
                                    type="datetime-local"
                                    required
                                    min={minDateTime}
                                    value={createForm.data.scheduled_at}
                                    onChange={(e) =>
                                        createForm.setData('scheduled_at', e.target.value)
                                    }
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={createForm.errors.scheduled_at} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ev-duration">Durasi (Menit)</Label>
                                <Input
                                    id="ev-duration"
                                    type="number"
                                    min={15}
                                    max={720}
                                    value={createForm.data.duration_minutes}
                                    onChange={(e) =>
                                        createForm.setData(
                                            'duration_minutes',
                                            Number(e.target.value),
                                        )
                                    }
                                    className="text-base sm:text-sm"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="ev-location">Lokasi</Label>
                            <Input
                                id="ev-location"
                                value={createForm.data.location}
                                onChange={(e) => createForm.setData('location', e.target.value)}
                                placeholder="Basecamp / Rumah Anggota / Cafe..."
                                className="text-base sm:text-sm"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="ev-desc">Deskripsi (Opsional)</Label>
                            <textarea
                                id="ev-desc"
                                rows={3}
                                value={createForm.data.description}
                                onChange={(e) => createForm.setData('description', e.target.value)}
                                className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="ev-poster">
                                Poster Acara (Otomatis dikompres &lt; 300KB)
                            </Label>
                            <Input
                                id="ev-poster"
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                    createForm.setData('poster', e.target.files?.[0] ?? null)
                                }
                            />
                            <InputError message={createForm.errors.poster} />
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCreateOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={createForm.processing}>
                                {createForm.processing ? 'Membuat...' : 'Simpan Acara'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Manage Event Types Modal */}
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
        </AuthenticatedLayout>
    );
}
