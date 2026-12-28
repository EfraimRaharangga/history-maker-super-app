import { Head, Link, router, useForm } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
    Briefcase,
    Cake,
    CalendarDays,
    CalendarPlus,
    Clock,
    Compass,
    Image as ImageIcon,
    LayoutDashboard,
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
import InputError from '@/components/input-error';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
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
import type {
    CalendarEventItem,
    EventSummaryItem,
    EventTypeItem,
    HomeBannerItem,
    HomeDraftItem,
    InternalMeetingScopeOption,
    InternalMeetingSummaryItem,
    MeetingModeValue,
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
    managedFamilyCareName: string | null;
    activeEventTypes: EventTypeItem[];
    canViewInternalMeetings: boolean;
    canCreateInternalMeetings: boolean;
    creatableInternalScopes: InternalMeetingScopeOption[];
    actorWilayahName: string | null;
}

function getLocalMinDateTime(): string {
    const now = new Date();
    now.setSeconds(0, 0);
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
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
        <div className="flex aspect-16/10 w-full flex-col justify-between bg-gradient-to-br from-[#F7EFE5] via-[#F4ECF8] to-[#EDE2F2] p-3.5">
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
    href?: string;
    onClick?: () => void;
}

export default function HomeEventsIndex({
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
    managedFamilyCareName,
    activeEventTypes = [],
    canViewInternalMeetings,
    canCreateInternalMeetings,
    creatableInternalScopes = [],
    actorWilayahName,
}: HomePageProps): React.ReactElement {
    const [createOpen, setCreateOpen] = React.useState(false);
    const [createInternalOpen, setCreateInternalOpen] = React.useState(false);
    const [pendingDraft, setPendingDraft] = React.useState<HomeDraftItem | null>(null);
    const [publishingDraft, setPublishingDraft] = React.useState(false);
    const minDateTime = React.useMemo(() => getLocalMinDateTime(), []);

    const createForm = useForm({
        title: '',
        event_type_id: activeEventTypes[0]?.id ?? '',
        scheduled_at: '',
        location: '',
        description: '',
        gdrive_archive_url: '',
        poster: null as File | null,
    });

    const internalForm = useForm({
        title: '',
        scope: creatableInternalScopes[0]?.value ?? 'wilayah_rayons',
        meeting_mode: 'offline' as MeetingModeValue,
        scheduled_at: '',
        location_or_link: '',
        agenda_notes: '',
    });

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

    const handleCreateInternalMeeting = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        internalForm.post(route('internal-meetings.store'), {
            onSuccess: () => {
                setCreateInternalOpen(false);
                internalForm.setData({
                    title: '',
                    scope: creatableInternalScopes[0]?.value ?? 'wilayah_rayons',
                    meeting_mode: 'offline',
                    scheduled_at: '',
                    location_or_link: '',
                    agenda_notes: '',
                });
            },
        });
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
            route('events.index'),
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
                    key: 'dashboard',
                    label: 'Dashboard',
                    icon: LayoutDashboard,
                    href: route('head.dashboard'),
                },
                {
                    key: 'feedback',
                    label: 'Feedback',
                    icon: MessageSquareText,
                    href: route('head.feedback.index'),
                },
                {
                    key: 'members',
                    label: 'Anggota',
                    icon: Users,
                    href: route('members.index'),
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
                    key: 'dashboard',
                    label: 'Dashboard',
                    icon: LayoutDashboard,
                    href: route('wilayah.dashboard'),
                },
                {
                    key: 'feedback',
                    label: 'Feedback',
                    icon: MessageSquareText,
                    href: route('wilayah.feedback'),
                },
                {
                    key: 'members',
                    label: 'Anggota',
                    icon: Users,
                    href: route('members.index'),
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
                    key: 'create-event',
                    label: 'Buat Acara',
                    icon: CalendarPlus,
                    onClick: () => setCreateOpen(true),
                },
                {
                    key: 'feedback',
                    label: 'Feedback',
                    icon: MessageSquareText,
                    href: route('feedback.data'),
                },
                {
                    key: 'members',
                    label: 'Anggota',
                    icon: Users,
                    href: route('members.index'),
                },
                {
                    key: 'dashboard',
                    label: 'Dashboard',
                    icon: LayoutDashboard,
                    href: route('lead.dashboard'),
                },
            ];
        }

        return [
            {
                key: 'events',
                label: 'Acara',
                icon: CalendarDays,
                href: route('events.all'),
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

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title="Home" />

            <div className="space-y-6 sm:space-y-8">
                {/* 1. Single compact context line (no big hero title/subtitle) */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <div className="inline-flex min-w-0 items-center gap-1.5">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        <span className="truncate">
                            <span className="font-medium text-ink">{roleLabel}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{contextLabel}</span>
                        </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                        {viewerScope === 'head' && (
                            <Link
                                href={route('head.banners.index')}
                                className="inline-flex min-h-8 items-center gap-1 font-medium text-primary hover:underline"
                            >
                                <ImageIcon className="h-3.5 w-3.5" />
                                <span>Kelola Banner</span>
                            </Link>
                        )}
                        {viewerScope === 'rayon' && (
                            <Link
                                href={route('calendar.index')}
                                className="inline-flex min-h-8 items-center gap-1 font-medium text-primary hover:underline"
                            >
                                <CalendarDays className="h-3.5 w-3.5" />
                                <span>Kalender</span>
                            </Link>
                        )}
                        {canCreateInternalMeetings && publishedInternalMeetings.length === 0 && (
                            <button
                                type="button"
                                onClick={() => setCreateInternalOpen(true)}
                                className="inline-flex min-h-8 items-center gap-1 font-medium text-primary hover:underline"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Meet Internal</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* 2. Banner Carousel (auto-collapses if no active banners) */}
                <HomeBannerCarousel banners={banners} />

                {/* 3. 4-Icon Shortcut Strip (1 row grid-cols-4 on mobile) */}
                <nav
                    aria-label="Pintasan cepat"
                    className="grid grid-cols-4 gap-2 sm:gap-4"
                >
                    {shortcuts.map((tile) => {
                        const content = (
                            <>
                                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary transition-colors duration-150 group-hover:bg-accent/70 sm:h-13 sm:w-13">
                                    <tile.icon className="h-5 w-5" />
                                </span>
                                <span className="line-clamp-1 text-center text-xs font-medium text-ink">
                                    {tile.label}
                                </span>
                            </>
                        );

                        if (tile.onClick) {
                            return (
                                <button
                                    key={tile.key}
                                    type="button"
                                    onClick={tile.onClick}
                                    className="group flex min-h-11 flex-col items-center justify-start gap-1.5 rounded-xl py-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    {content}
                                </button>
                            );
                        }

                        return (
                            <Link
                                key={tile.key}
                                href={tile.href ?? '#'}
                                className="group flex min-h-11 flex-col items-center justify-start gap-1.5 rounded-xl py-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                                {content}
                            </Link>
                        );
                    })}
                </nav>

                {/* 4. Head Depart FC Inline Calendar (right below 4-icon shortcuts) */}
                {showHomeCalendar && (
                    <section className="space-y-3 border-t border-border/80 pt-6">
                        <EditorialCalendar
                            month={calendarMonth}
                            items={calendarEvents}
                            showFcPrefix={selectedFamilyCareId === 'all'}
                            onMonthChange={(nextMonth) =>
                                navigateCalendar({ calendar_month: nextMonth })
                            }
                            headerExtra={
                                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                                    <select
                                        aria-label="Filter kalender per Wilayah"
                                        value={selectedWilayahId}
                                        onChange={(e) =>
                                            navigateCalendar({ wilayah_id: e.target.value })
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

                                    <select
                                        aria-label="Filter kalender per Rayon"
                                        value={selectedFamilyCareId}
                                        onChange={(e) =>
                                            navigateCalendar({ family_care_id: e.target.value })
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

                                    {canShowBirthdays && (
                                        <label className="inline-flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg bg-secondary px-3 py-2 text-xs text-foreground sm:min-h-10 sm:w-auto">
                                            <Checkbox
                                                checked={showParticipantBirthdays}
                                                onCheckedChange={(checked) =>
                                                    navigateCalendar({
                                                        show_participant_birthdays: Boolean(checked),
                                                    })
                                                }
                                            />
                                            <Cake className="h-4 w-4 shrink-0 text-amber-600" />
                                            <span>Ulang tahun Participant</span>
                                        </label>
                                    )}
                                </div>
                            }
                        />
                    </section>
                )}

                {/* 5. Compact Draft Strip (hidden when 0) */}
                {draftItems.length > 0 && (
                    <section
                        aria-label="Daftar Draft"
                        className="rounded-xl border border-amber-200/80 bg-secondary/75 p-4"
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
                                        className="h-10 shrink-0 rounded-lg bg-primary px-3 text-xs text-primary-foreground hover:bg-[#6534C4] sm:h-8"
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
                <HorizontalShelf title="Acara Published" seeAllHref={route('events.all')}>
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
                                <button
                                    type="button"
                                    onClick={() => setCreateInternalOpen(true)}
                                    className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg bg-secondary px-2.5 text-xs font-medium text-primary transition-colors hover:bg-accent/70"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">Buat Meet Internal</span>
                                    <span className="sm:hidden">Buat</span>
                                </button>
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
                    seeAllHref={route('events.all', { tab: 'done' })}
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

            {/* Publish Draft Confirmation */}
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

            {/* Create Event Modal (Leader Rayon FC) */}
            {canManageEvents && (
                <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl p-5 sm:max-w-lg sm:p-6">
                        <DialogHeader>
                            <DialogTitle>Buat Acara FC Baru</DialogTitle>
                            <DialogDescription>
                                {managedFamilyCareName ? `Untuk ${managedFamilyCareName}. ` : ''}
                                Acara baru disimpan otomatis sebagai Draft dan dapat dipublikasikan dari Home atau halaman detail acara.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleCreateEvent} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="home-ev-title">Judul Pertemuan / Acara</Label>
                                <Input
                                    id="home-ev-title"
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
                                    <Label htmlFor="home-ev-type">Jenis Acara</Label>
                                    <select
                                        id="home-ev-type"
                                        required
                                        value={createForm.data.event_type_id}
                                        onChange={(e) =>
                                            createForm.setData('event_type_id', e.target.value)
                                        }
                                        className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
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
                                    <Label htmlFor="home-ev-date">Tanggal &amp; Jam</Label>
                                    <Input
                                        id="home-ev-date"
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
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="home-ev-location">Lokasi</Label>
                                <Input
                                    id="home-ev-location"
                                    value={createForm.data.location}
                                    onChange={(e) => createForm.setData('location', e.target.value)}
                                    placeholder="Basecamp / Rumah Anggota / Cafe..."
                                    className="text-base sm:text-sm"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="home-ev-desc">Deskripsi (Opsional)</Label>
                                <textarea
                                    id="home-ev-desc"
                                    rows={3}
                                    value={createForm.data.description}
                                    onChange={(e) =>
                                        createForm.setData('description', e.target.value)
                                    }
                                    className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="home-ev-poster">
                                    Poster Acara (Otomatis dikompres &lt; 300KB)
                                </Label>
                                <Input
                                    id="home-ev-poster"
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
            )}

            {/* Create Internal Meeting Modal (Head & Leader Wilayah) */}
            {canCreateInternalMeetings && (
                <Dialog open={createInternalOpen} onOpenChange={setCreateInternalOpen}>
                    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl p-5 sm:max-w-lg sm:p-6">
                        <DialogHeader>
                            <DialogTitle>Buat Meet Internal Baru</DialogTitle>
                            <DialogDescription>
                                Rapat baru disimpan otomatis sebagai Draft dan terpisah dari analitik Acara FC.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleCreateInternalMeeting} className="space-y-4">
                            {creatableInternalScopes.length === 1 ? (
                                <div className="rounded-lg bg-secondary px-3.5 py-3 text-xs text-foreground">
                                    Mengundang seluruh{' '}
                                    <strong>Leader Wilayah &amp; Leader Rayon FC</strong> di{' '}
                                    <strong>{actorWilayahName ?? 'Wilayah Anda'}</strong>.
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <Label>Peserta yang Diundang</Label>
                                    <div className="space-y-2">
                                        {creatableInternalScopes.map((opt) => (
                                            <label
                                                key={opt.value}
                                                className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors duration-150 ${
                                                    internalForm.data.scope === opt.value
                                                        ? 'border-primary bg-accent/50'
                                                        : 'border-border bg-card hover:bg-secondary/50'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="home_internal_scope"
                                                    value={opt.value}
                                                    checked={internalForm.data.scope === opt.value}
                                                    onChange={() =>
                                                        internalForm.setData('scope', opt.value)
                                                    }
                                                    className="mt-1 h-4 w-4 accent-[#7743DB]"
                                                />
                                                <div className="min-w-0">
                                                    <div className="text-sm font-medium text-ink">
                                                        {opt.label}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {opt.description}
                                                    </div>
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                    <InputError message={internalForm.errors.scope} />
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor="home-im-title">Judul Rapat</Label>
                                <Input
                                    id="home-im-title"
                                    required
                                    value={internalForm.data.title}
                                    onChange={(e) => internalForm.setData('title', e.target.value)}
                                    placeholder="Contoh: Koordinasi Leader Bulanan"
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={internalForm.errors.title} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="home-im-date">Tanggal &amp; Jam</Label>
                                <Input
                                    id="home-im-date"
                                    type="datetime-local"
                                    required
                                    min={minDateTime}
                                    value={internalForm.data.scheduled_at}
                                    onChange={(e) =>
                                        internalForm.setData('scheduled_at', e.target.value)
                                    }
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={internalForm.errors.scheduled_at} />
                            </div>

                            <div className="space-y-2">
                                <Label>Format Rapat</Label>
                                <div className="grid grid-cols-2 gap-2.5">
                                    {(
                                        [
                                            {
                                                value: 'offline' as const,
                                                label: 'Offline',
                                                Icon: MapPin,
                                            },
                                            {
                                                value: 'online' as const,
                                                label: 'Online',
                                                Icon: Video,
                                            },
                                        ] as const
                                    ).map((mode) => {
                                        const isSelected =
                                            internalForm.data.meeting_mode === mode.value;
                                        return (
                                            <button
                                                key={mode.value}
                                                type="button"
                                                aria-pressed={isSelected}
                                                onClick={() =>
                                                    internalForm.setData('meeting_mode', mode.value)
                                                }
                                                className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors duration-150 ${
                                                    isSelected
                                                        ? 'border-primary bg-accent/60 text-primary'
                                                        : 'border-border bg-card text-foreground hover:bg-secondary/60'
                                                }`}
                                            >
                                                <mode.Icon className="h-4 w-4 shrink-0" />
                                                <span>{mode.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <InputError message={internalForm.errors.meeting_mode} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="home-im-location">
                                    {internalForm.data.meeting_mode === 'offline'
                                        ? 'Tempat / Lokasi'
                                        : 'Link Meeting (Opsional)'}
                                </Label>
                                <Input
                                    id="home-im-location"
                                    value={internalForm.data.location_or_link}
                                    onChange={(e) =>
                                        internalForm.setData('location_or_link', e.target.value)
                                    }
                                    placeholder={
                                        internalForm.data.meeting_mode === 'offline'
                                            ? 'Contoh: Basecamp History Maker / Ruang Rapat'
                                            : 'Contoh: https://meet.google.com/... atau https://zoom.us/...'
                                    }
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={internalForm.errors.location_or_link} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="home-im-agenda">Agenda / Catatan (Opsional)</Label>
                                <textarea
                                    id="home-im-agenda"
                                    rows={3}
                                    value={internalForm.data.agenda_notes}
                                    onChange={(e) =>
                                        internalForm.setData('agenda_notes', e.target.value)
                                    }
                                    placeholder="Tuliskan poin pembahasan atau agenda rapat..."
                                    className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                                />
                                <InputError message={internalForm.errors.agenda_notes} />
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setCreateInternalOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button type="submit" disabled={internalForm.processing}>
                                    {internalForm.processing ? 'Menyimpan...' : 'Simpan Meet Internal'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            )}
        </AuthenticatedLayout>
    );
}
