import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Briefcase,
    Clock,
    Lock,
    MapPin,
    Search,
    Users,
    Video,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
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
import type {
    InternalMeetingScopeOption,
    InternalMeetingSummaryItem,
    MeetingModeValue,
    PaginationMeta,
} from '@/types';

interface InternalMeetingsIndexProps {
    contextLabel: string;
    initialTab: 'upcoming' | 'done';
    canCreateInternalMeetings: boolean;
    creatableInternalScopes: InternalMeetingScopeOption[];
    actorWilayahName: string | null;
    internalMeetingsUpcoming: InternalMeetingSummaryItem[];
    internalMeetingsDone: InternalMeetingSummaryItem[];
    internalMeetingsDonePagination: PaginationMeta;
    filters: {
        search: string;
    };
}

function getLocalMinDateTime(): string {
    const now = new Date();
    now.setSeconds(0, 0);
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function statusDotColor(status: InternalMeetingSummaryItem['status']): string {
    if (status === 'published') return 'bg-emerald-500';
    if (status === 'draft') return 'bg-amber-500';
    return 'bg-muted-foreground';
}

export default function InternalMeetingsIndex({
    contextLabel,
    initialTab,
    canCreateInternalMeetings,
    creatableInternalScopes = [],
    actorWilayahName,
    internalMeetingsUpcoming = [],
    internalMeetingsDone = [],
    internalMeetingsDonePagination,
    filters,
}: InternalMeetingsIndexProps): React.ReactElement {
    const [tab, setTab] = React.useState<'upcoming' | 'done'>(initialTab ?? 'upcoming');
    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [createOpen, setCreateOpen] = React.useState(false);
    const minDateTime = React.useMemo(() => getLocalMinDateTime(), []);

    React.useEffect(() => {
        setTab(initialTab ?? 'upcoming');
    }, [initialTab]);

    React.useEffect(() => {
        setSearchInput(filters?.search ?? '');
    }, [filters?.search]);

    const form = useForm({
        title: '',
        scope: creatableInternalScopes[0]?.value ?? 'wilayah_rayons',
        meeting_mode: 'offline' as MeetingModeValue,
        scheduled_at: '',
        location_or_link: '',
        agenda_notes: '',
    });

    const displayed = tab === 'upcoming' ? internalMeetingsUpcoming : internalMeetingsDone;

    const navigateQuery = (overrides: { tab?: 'upcoming' | 'done'; search?: string }): void => {
        const nextTab = overrides.tab ?? tab;
        const nextSearch = overrides.search !== undefined ? overrides.search : searchInput;
        router.get(
            route('internal-meetings.index'),
            {
                tab: nextTab === 'done' ? 'done' : undefined,
                search: nextSearch.trim() !== '' ? nextSearch.trim() : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleCreate = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        form.post(route('internal-meetings.store'), {
            onSuccess: () => {
                setCreateOpen(false);
                form.setData({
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

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title="Meet Internal" />

            <div className="space-y-6">
                <Link
                    href={route('events.index')}
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary sm:text-xs"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Kembali ke Home</span>
                </Link>

                <PageHeader
                    eyebrow={contextLabel}
                    title="Meet Internal"
                    description="Daftar lengkap rapat koordinasi leader dan arsip notulensi yang terpisah dari analitik Acara FC."
                    actions={
                        canCreateInternalMeetings ? (
                            <Button
                                type="button"
                                onClick={() => setCreateOpen(true)}
                                className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-[#6534C4] sm:h-10 sm:w-auto"
                            >
                                <Briefcase className="h-4 w-4" />
                                <span>Buat Meet Internal</span>
                            </Button>
                        ) : undefined
                    }
                />

                <section className="space-y-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="no-scrollbar flex items-center gap-6 overflow-x-auto border-b border-border/80 sm:border-b-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setTab('upcoming');
                                    navigateQuery({ tab: 'upcoming' });
                                }}
                                className={`-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-0.5 text-sm whitespace-nowrap tabular-nums transition-colors duration-150 ${
                                    tab === 'upcoming'
                                        ? 'border-primary font-medium text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-ink'
                                }`}
                            >
                                Akan Datang ({internalMeetingsUpcoming.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setTab('done');
                                    navigateQuery({ tab: 'done' });
                                }}
                                className={`-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-0.5 text-sm whitespace-nowrap tabular-nums transition-colors duration-150 ${
                                    tab === 'done'
                                        ? 'border-primary font-medium text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-ink'
                                }`}
                            >
                                Selesai ({internalMeetingsDonePagination?.total ?? internalMeetingsDone.length})
                            </button>
                        </div>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                navigateQuery({ search: searchInput });
                            }}
                            className="w-full sm:w-72"
                        >
                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Cari judul, lokasi, atau notulensi"
                                    className="h-11 w-full rounded-lg bg-secondary pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                />
                            </div>
                        </form>
                    </div>

                    {displayed.length === 0 ? (
                        <EmptyState
                            title={
                                tab === 'upcoming'
                                    ? 'Belum ada Meet Internal terjadwal'
                                    : 'Belum ada Meet Internal yang selesai'
                            }
                            description={
                                canCreateInternalMeetings
                                    ? 'Buat jadwal rapat koordinasi leader untuk mencatat kehadiran dan notulensi.'
                                    : 'Jadwal rapat leader yang mengundang Anda akan muncul di sini.'
                            }
                        />
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {displayed.map((meeting) => (
                                <Link
                                    key={meeting.id}
                                    href={route('internal-meetings.show', meeting.id)}
                                    className="group flex h-full flex-col justify-between gap-4 rounded-xl border border-lavender/70 bg-accent/20 p-5 transition-colors duration-150 hover:bg-accent/45"
                                >
                                    <div className="space-y-2.5">
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${statusDotColor(meeting.status)}`}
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

                                        {meeting.agenda_notes && (
                                            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                                {meeting.agenda_notes}
                                            </p>
                                        )}

                                        <div className="space-y-1 pt-0.5 text-xs text-muted-foreground">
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
                                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}

                    {tab === 'done' && (
                        <PaginationBar pagination={internalMeetingsDonePagination} label="rapat" />
                    )}
                </section>
            </div>

            {canCreateInternalMeetings && (
                <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl p-5 sm:max-w-lg sm:p-6">
                        <DialogHeader>
                            <DialogTitle>Buat Meet Internal Baru</DialogTitle>
                            <DialogDescription>
                                Rapat baru disimpan otomatis sebagai Draft dan terpisah dari analitik Acara FC.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleCreate} className="space-y-4">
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
                                                    form.data.scope === opt.value
                                                        ? 'border-primary bg-accent/50'
                                                        : 'border-border bg-card hover:bg-secondary/50'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="im_index_scope"
                                                    value={opt.value}
                                                    checked={form.data.scope === opt.value}
                                                    onChange={() => form.setData('scope', opt.value)}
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
                                    <InputError message={form.errors.scope} />
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor="idx-im-title">Judul Rapat</Label>
                                <Input
                                    id="idx-im-title"
                                    required
                                    value={form.data.title}
                                    onChange={(e) => form.setData('title', e.target.value)}
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.title} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="idx-im-date">Tanggal &amp; Jam</Label>
                                <Input
                                    id="idx-im-date"
                                    type="datetime-local"
                                    required
                                    min={minDateTime}
                                    value={form.data.scheduled_at}
                                    onChange={(e) => form.setData('scheduled_at', e.target.value)}
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.scheduled_at} />
                            </div>

                            <div className="space-y-2">
                                <Label>Format Rapat</Label>
                                <div className="grid grid-cols-2 gap-2.5">
                                    {(
                                        [
                                            { value: 'offline' as const, label: 'Offline', Icon: MapPin },
                                            { value: 'online' as const, label: 'Online', Icon: Video },
                                        ] as const
                                    ).map((mode) => {
                                        const isSelected = form.data.meeting_mode === mode.value;
                                        return (
                                            <button
                                                key={mode.value}
                                                type="button"
                                                aria-pressed={isSelected}
                                                onClick={() => form.setData('meeting_mode', mode.value)}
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
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="idx-im-location">
                                    {form.data.meeting_mode === 'offline'
                                        ? 'Tempat / Lokasi'
                                        : 'Link Meeting (Opsional)'}
                                </Label>
                                <Input
                                    id="idx-im-location"
                                    value={form.data.location_or_link}
                                    onChange={(e) =>
                                        form.setData('location_or_link', e.target.value)
                                    }
                                    placeholder={
                                        form.data.meeting_mode === 'offline'
                                            ? 'Contoh: Basecamp History Maker / Ruang Rapat'
                                            : 'Contoh: https://meet.google.com/...'
                                    }
                                    className="text-base sm:text-sm"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="idx-im-agenda">Agenda / Catatan (Opsional)</Label>
                                <textarea
                                    id="idx-im-agenda"
                                    rows={3}
                                    value={form.data.agenda_notes}
                                    onChange={(e) => form.setData('agenda_notes', e.target.value)}
                                    className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                                />
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setCreateOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button type="submit" disabled={form.processing}>
                                    {form.processing ? 'Menyimpan...' : 'Simpan Meet Internal'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            )}
        </AuthenticatedLayout>
    );
}
