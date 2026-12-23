import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarPlus,
    Clock,
    MapPin,
    Plus,
    Search,
    Settings2,
    Users,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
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
import type { EventSummaryItem, EventTypeItem } from '@/types';

interface EventsIndexProps {
    familyCareName: string;
    upcomingEvents: EventSummaryItem[];
    doneEvents: EventSummaryItem[];
    activeEventTypes: EventTypeItem[];
    allEventTypes: EventTypeItem[];
    canManageEvents: boolean;
    filters: {
        event_type_id: string;
        search: string;
    };
}

function getLocalMinDateTime(): string {
    const now = new Date();
    now.setSeconds(0, 0);
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export default function EventsIndex({
    familyCareName,
    upcomingEvents = [],
    doneEvents = [],
    activeEventTypes = [],
    allEventTypes = [],
    canManageEvents,
    filters,
}: EventsIndexProps): React.ReactElement {
    const [tab, setTab] = React.useState<'upcoming' | 'done'>('upcoming');
    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [createOpen, setCreateOpen] = React.useState(false);
    const [typesOpen, setTypesOpen] = React.useState(false);
    const minDateTime = React.useMemo(() => getLocalMinDateTime(), []);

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

    const applyFilters = (overrides: Partial<EventsIndexProps['filters']>): void => {
        const next = {
            event_type_id: overrides.event_type_id ?? filters?.event_type_id ?? 'all',
            search: overrides.search !== undefined ? overrides.search : searchInput,
        };
        router.get(
            route('events.index'),
            {
                event_type_id: next.event_type_id === 'all' ? undefined : next.event_type_id,
                search: next.search.trim() !== '' ? next.search.trim() : undefined,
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

    return (
        <AuthenticatedLayout contextLabel={familyCareName}>
            <Head title="Acara FC" />

            <div className="space-y-8">
                <PageHeader
                    eyebrow={familyCareName}
                    title="Pusat Acara FC"
                    description={
                        canManageEvents
                            ? 'Buat dan kelola pertemuan Rayon FC, catatan absensi, PIN feedback anonim, materi renungan, dan galeri dokumentasi.'
                            : 'Lihat jadwal pertemuan mendatang, ringkasan renungan, dan dokumentasi acara Family Care Anda.'
                    }
                    actions={
                        canManageEvents ? (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setTypesOpen(true)}
                                    className="h-10 bg-white"
                                >
                                    <Settings2 className="h-4 w-4" />
                                    <span>Jenis Acara</span>
                                </Button>
                                <Button
                                    type="button"
                                    onClick={() => setCreateOpen(true)}
                                    className="h-10 bg-stone-900 text-white hover:bg-stone-800"
                                >
                                    <CalendarPlus className="h-4 w-4" />
                                    <span>Buat Acara</span>
                                </Button>
                            </>
                        ) : undefined
                    }
                />

                {/* Tabs + Filter */}
                <div className="flex flex-col justify-between gap-4 border-b border-stone-200/80 pb-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-6">
                        <button
                            type="button"
                            onClick={() => setTab('upcoming')}
                            className={`text-sm transition-colors ${
                                tab === 'upcoming'
                                    ? 'font-medium text-stone-900 underline decoration-stone-900 decoration-2 underline-offset-[14px]'
                                    : 'text-stone-500 hover:text-stone-800'
                            }`}
                        >
                            Akan Datang ({upcomingEvents.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('done')}
                            className={`text-sm transition-colors ${
                                tab === 'done'
                                    ? 'font-medium text-stone-900 underline decoration-stone-900 decoration-2 underline-offset-[14px]'
                                    : 'text-stone-500 hover:text-stone-800'
                            }`}
                        >
                            Arsip Done ({doneEvents.length})
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            aria-label="Filter jenis acara"
                            value={filters?.event_type_id ?? 'all'}
                            onChange={(e) => applyFilters({ event_type_id: e.target.value })}
                            className="h-9 rounded-md bg-stone-100/80 px-3 text-xs text-stone-800 focus:outline-none"
                        >
                            <option value="all">Semua Jenis Acara</option>
                            {allEventTypes.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.name}
                                </option>
                            ))}
                        </select>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters({ search: searchInput });
                            }}
                            className="flex flex-1 items-center gap-1.5 sm:w-56"
                        >
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                                <input
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Cari acara..."
                                    className="h-9 w-full rounded-md bg-stone-100/80 pr-3 pl-8 text-base text-stone-800 placeholder:text-stone-400 focus:outline-none sm:text-sm"
                                />
                            </div>
                        </form>
                    </div>
                </div>

                {/* Editorial Event List */}
                {displayedEvents.length === 0 ? (
                    <EmptyState
                        title={
                            tab === 'upcoming'
                                ? 'Belum ada acara terjadwal'
                                : 'Belum ada arsip acara Done'
                        }
                        description={
                            canManageEvents
                                ? 'Buat jadwal pertemuan Rayon FC baru untuk mulai mencatat kehadiran dan mengumpulkan masukan anonim.'
                                : 'Jadwal pertemuan terbaru dari Leader Rayon FC akan muncul di sini.'
                        }
                    />
                ) : (
                    <div className="divide-y divide-stone-200/70">
                        {displayedEvents.map((ev) => {
                            const dotColor =
                                ev.status === 'published'
                                    ? 'bg-emerald-500'
                                    : ev.status === 'draft'
                                      ? 'bg-amber-500'
                                      : 'bg-stone-400';

                            return (
                                <Link
                                    key={ev.id}
                                    href={route('events.show', ev.id)}
                                    className="group flex flex-col gap-4 py-5 transition-colors hover:bg-stone-100/50 sm:flex-row sm:items-center sm:justify-between sm:px-2"
                                >
                                    <div className="flex min-w-0 items-start gap-4">
                                        {ev.poster_url && (
                                            <img
                                                src={ev.poster_url}
                                                alt={ev.title}
                                                className="h-16 w-16 shrink-0 rounded-md object-cover"
                                            />
                                        )}
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-stone-500">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                                                    <span>{ev.status_label}</span>
                                                </span>
                                                <span aria-hidden="true">·</span>
                                                <span>{ev.event_type_name}</span>
                                                {canManageEvents && ev.is_pin_active && ev.feedback_pin && (
                                                    <>
                                                        <span aria-hidden="true">·</span>
                                                        <span className="font-mono font-semibold text-indigo-700">
                                                            PIN {ev.feedback_pin}
                                                        </span>
                                                    </>
                                                )}
                                            </div>

                                            <h3 className="font-heading text-base font-semibold text-stone-900 group-hover:text-indigo-700">
                                                {ev.title}
                                            </h3>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                                                <span className="inline-flex items-center gap-1 font-mono">
                                                    <Clock className="h-3.5 w-3.5 text-stone-400" />
                                                    {ev.event_date_formatted}
                                                </span>
                                                {ev.location && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <MapPin className="h-3.5 w-3.5 text-stone-400" />
                                                        {ev.location}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                                        <div className="flex items-center gap-4 font-mono text-xs text-stone-500">
                                            <span className="inline-flex items-center gap-1">
                                                <Users className="h-3.5 w-3.5 text-stone-400" />
                                                {ev.present_count}
                                            </span>
                                            {canManageEvents && ev.feedbacks_count > 0 && (
                                                <span className="text-stone-500">
                                                    {ev.feedbacks_count} masukan
                                                </span>
                                            )}
                                        </div>
                                        <ArrowRight className="h-4 w-4 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-900" />
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create Event Modal */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Buat Acara FC Baru</DialogTitle>
                        <DialogDescription>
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
                                    onChange={(e) => createForm.setData('event_type_id', e.target.value)}
                                    className="flex h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-base sm:h-9 sm:text-sm"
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
                                    className="flex h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-base sm:h-9 sm:text-sm"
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
                                    onChange={(e) => createForm.setData('scheduled_at', e.target.value)}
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
                                        createForm.setData('duration_minutes', Number(e.target.value))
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
                                className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-base focus:outline-none sm:text-sm"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="ev-poster">Poster Acara (Otomatis dikompres &lt; 300KB)</Label>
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
                            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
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
                <DialogContent className="sm:max-w-md">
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

                    <div className="divide-y divide-stone-200/70 border-t border-stone-200/70">
                        {allEventTypes.map((type) => (
                            <div
                                key={type.id}
                                className="flex items-center justify-between py-2.5 text-sm"
                            >
                                <div>
                                    <span className="font-medium text-stone-800">{type.name}</span>
                                    <span className="ml-2 font-mono text-xs text-stone-400">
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
                                    className="text-xs text-stone-500"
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
