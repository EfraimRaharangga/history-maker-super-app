import { Head, Link, useForm } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
    ArrowLeft,
    CalendarClock,
    ChevronDown,
    ChevronRight,
    MapPin,
    Users,
    Video,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { InternalMeetingScopeOption, MeetingModeValue } from '@/types';

interface InternalMeetingCreateProps {
    contextLabel: string;
    creatableInternalScopes: InternalMeetingScopeOption[];
    actorWilayahName: string | null;
}

type ActiveEditor = 'schedule' | 'scope' | 'mode' | 'location' | null;

function getLocalMinDateTime(): string {
    const now = new Date();
    now.setSeconds(0, 0);
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function formatDateTimeDisplay(value: string): string {
    if (!value) return 'Pilih tanggal & jam';
    try {
        return `${format(parseISO(value), 'EEEE, d MMM yyyy · HH:mm', { locale: idLocale })} WIB`;
    } catch {
        return value;
    }
}

export default function InternalMeetingCreate({
    contextLabel,
    creatableInternalScopes = [],
    actorWilayahName,
}: InternalMeetingCreateProps): React.ReactElement {
    const minDateTime = React.useMemo(() => getLocalMinDateTime(), []);
    const [activeEditor, setActiveEditor] = React.useState<ActiveEditor>(null);
    const [showOptional, setShowOptional] = React.useState(false);

    const form = useForm({
        title: '',
        scope: creatableInternalScopes[0]?.value ?? 'wilayah_rayons',
        meeting_mode: 'offline' as MeetingModeValue,
        scheduled_at: '',
        location_or_link: '',
        agenda_notes: '',
    });

    const selectedScope = creatableInternalScopes.find((s) => s.value === form.data.scope);
    const isSingleScope = creatableInternalScopes.length === 1;

    const canSubmit =
        !form.processing && form.data.title.trim() !== '' && form.data.scheduled_at !== '';

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        form.post(route('internal-meetings.store'), {
            onError: (errors) => {
                if (errors.scheduled_at) setActiveEditor('schedule');
                else if (errors.scope && !isSingleScope) setActiveEditor('scope');
                else if (errors.meeting_mode) setActiveEditor('mode');
                else if (errors.location_or_link) setActiveEditor('location');
                else if (errors.agenda_notes) setShowOptional(true);
            },
        });
    };

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title="Buat Meet Internal" />

            <form onSubmit={handleSubmit} className="mx-auto flex max-w-2xl flex-col pb-24">
                {/* Header */}
                <div className="mb-5 flex items-center gap-2">
                    <Link
                        href={route('internal-meetings.index')}
                        aria-label="Kembali ke Meet Internal"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-ink"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <div className="min-w-0">
                        <h1 className="font-heading text-xl font-semibold text-ink">
                            Buat Meet Internal
                        </h1>
                        <p className="truncate text-xs text-muted-foreground">{contextLabel}</p>
                    </div>
                </div>

                {/* Top Clean Borderless Title Input */}
                <div className="space-y-1 border-b border-border pb-6">
                    <label htmlFor="create-im-title" className="sr-only">
                        Judul Rapat
                    </label>
                    <textarea
                        id="create-im-title"
                        required
                        rows={2}
                        maxLength={160}
                        value={form.data.title}
                        onChange={(e) => form.setData('title', e.target.value)}
                        placeholder="Tulis judul rapat leader..."
                        className="w-full resize-none bg-transparent font-heading text-xl font-semibold leading-snug text-ink placeholder:text-muted-foreground/80 focus:outline-none"
                    />
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>Status awal: Draft · Terpisah dari Acara FC</span>
                        <span className="font-mono tabular-nums">
                            {form.data.title.length}/160
                        </span>
                    </div>
                    <InputError message={form.errors.title} />
                </div>

                {/* Middle Required Rows */}
                <div className="divide-y divide-border border-b border-border">
                    <button
                        type="button"
                        onClick={() => setActiveEditor('schedule')}
                        className="flex min-h-16 w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <div className="flex min-w-0 items-center gap-3.5">
                            <CalendarClock className="h-5 w-5 shrink-0 text-primary" />
                            <div className="min-w-0">
                                <div className="text-xs text-muted-foreground">Tanggal &amp; Jam</div>
                                <div
                                    className={`truncate text-sm font-medium tabular-nums ${
                                        form.data.scheduled_at ? 'text-ink' : 'text-muted-foreground'
                                    }`}
                                >
                                    {formatDateTimeDisplay(form.data.scheduled_at)}
                                </div>
                                <InputError message={form.errors.scheduled_at} />
                            </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    {isSingleScope ? (
                        <div className="flex min-h-16 items-center gap-3.5 py-3">
                            <Users className="h-5 w-5 shrink-0 text-primary" />
                            <div className="min-w-0">
                                <div className="text-xs text-muted-foreground">Sasaran Peserta</div>
                                <div className="text-sm font-medium text-ink">
                                    Leader Wilayah &amp; Rayon ({actorWilayahName ?? 'Wilayah Anda'})
                                </div>
                            </div>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setActiveEditor('scope')}
                            className="flex min-h-16 w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <div className="flex min-w-0 items-center gap-3.5">
                                <Users className="h-5 w-5 shrink-0 text-primary" />
                                <div className="min-w-0">
                                    <div className="text-xs text-muted-foreground">
                                        Sasaran Peserta
                                    </div>
                                    <div className="truncate text-sm font-medium text-ink">
                                        {selectedScope?.label ?? 'Pilih sasaran'}
                                    </div>
                                    <InputError message={form.errors.scope} />
                                </div>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setActiveEditor('mode')}
                        className="flex min-h-16 w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <div className="flex min-w-0 items-center gap-3.5">
                            {form.data.meeting_mode === 'online' ? (
                                <Video className="h-5 w-5 shrink-0 text-primary" />
                            ) : (
                                <MapPin className="h-5 w-5 shrink-0 text-primary" />
                            )}
                            <div className="min-w-0">
                                <div className="text-xs text-muted-foreground">Mode Rapat</div>
                                <div className="text-sm font-medium text-ink">
                                    {form.data.meeting_mode === 'online' ? 'Online' : 'Offline'}
                                </div>
                                <InputError message={form.errors.meeting_mode} />
                            </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveEditor('location')}
                        className="flex min-h-16 w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <div className="flex min-w-0 items-center gap-3.5">
                            {form.data.meeting_mode === 'online' ? (
                                <Video className="h-5 w-5 shrink-0 text-muted-foreground" />
                            ) : (
                                <MapPin className="h-5 w-5 shrink-0 text-muted-foreground" />
                            )}
                            <div className="min-w-0">
                                <div className="text-xs text-muted-foreground">
                                    {form.data.meeting_mode === 'offline'
                                        ? 'Tempat / Lokasi'
                                        : 'Link Meeting (Opsional)'}
                                </div>
                                <div
                                    className={`truncate text-sm font-medium ${
                                        form.data.location_or_link
                                            ? 'text-ink'
                                            : 'text-muted-foreground'
                                    }`}
                                >
                                    {form.data.location_or_link ||
                                        (form.data.meeting_mode === 'offline'
                                            ? 'Isi tempat rapat'
                                            : 'Tambahkan tautan Zoom / Meet')}
                                </div>
                                <InputError message={form.errors.location_or_link} />
                            </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>
                </div>

                {/* Collapsible Optional Section */}
                <div className="border-b border-border">
                    <button
                        type="button"
                        onClick={() => setShowOptional((prev) => !prev)}
                        aria-expanded={showOptional}
                        className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left text-sm font-medium text-ink hover:bg-secondary/35 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <span>Info tambahan (opsional)</span>
                        <ChevronDown
                            className={`h-4 w-4 text-muted-foreground transition-transform duration-150 ${
                                showOptional ? 'rotate-180' : ''
                            }`}
                        />
                    </button>

                    {showOptional && (
                        <div className="space-y-1.5 pb-5">
                            <Label htmlFor="create-im-agenda">Agenda / Catatan</Label>
                            <textarea
                                id="create-im-agenda"
                                rows={4}
                                value={form.data.agenda_notes}
                                onChange={(e) => form.setData('agenda_notes', e.target.value)}
                                placeholder="Tuliskan poin pembahasan atau agenda rapat..."
                                className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                            />
                            <InputError message={form.errors.agenda_notes} />
                        </div>
                    )}
                </div>

                {/* Sticky Bottom Action Bar */}
                <div className="sticky bottom-16 z-20 -mx-4 mt-6 border-t border-border/80 bg-background/95 px-4 py-3 backdrop-blur-xs md:bottom-0 md:mx-0 md:px-0">
                    <Button
                        type="submit"
                        disabled={!canSubmit}
                        className="h-12 w-full rounded-xl bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                        {form.processing ? 'Menyimpan...' : 'Simpan sebagai Draft'}
                    </Button>
                </div>
            </form>

            {/* Editor Sheet: Schedule */}
            <Dialog
                open={activeEditor === 'schedule'}
                onOpenChange={(open) => !open && setActiveEditor(null)}
            >
                <DialogContent mobileSheet className="sm:max-w-sm">
                    <DialogHeader className="text-left">
                        <DialogTitle>Tanggal &amp; Jam Rapat</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2 py-2">
                        <Label htmlFor="sheet-im-date">Waktu pelaksanaan</Label>
                        <Input
                            id="sheet-im-date"
                            type="datetime-local"
                            min={minDateTime}
                            value={form.data.scheduled_at}
                            onChange={(e) => form.setData('scheduled_at', e.target.value)}
                            className="h-11 text-base sm:text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                            Jadwal rapat baru tidak boleh di masa lalu.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            onClick={() => setActiveEditor(null)}
                            className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            Selesai
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Editor Sheet: Scope */}
            {!isSingleScope && (
                <Dialog
                    open={activeEditor === 'scope'}
                    onOpenChange={(open) => !open && setActiveEditor(null)}
                >
                    <DialogContent mobileSheet className="sm:max-w-md">
                        <DialogHeader className="text-left">
                            <DialogTitle>Sasaran Peserta</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-2 py-1">
                            {creatableInternalScopes.map((opt) => {
                                const selected = form.data.scope === opt.value;
                                return (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => {
                                            form.setData('scope', opt.value);
                                            setActiveEditor(null);
                                        }}
                                        className={`flex min-h-12 w-full flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                                            selected
                                                ? 'border-primary bg-accent/50'
                                                : 'border-border bg-card hover:bg-secondary/50'
                                        }`}
                                    >
                                        <span className="text-sm font-medium text-ink">
                                            {opt.label}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {opt.description}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </DialogContent>
                </Dialog>
            )}

            {/* Editor Sheet: Meeting Mode */}
            <Dialog
                open={activeEditor === 'mode'}
                onOpenChange={(open) => !open && setActiveEditor(null)}
            >
                <DialogContent mobileSheet className="sm:max-w-sm">
                    <DialogHeader className="text-left">
                        <DialogTitle>Mode Rapat</DialogTitle>
                    </DialogHeader>
                    <div className="grid grid-cols-2 gap-2.5 py-2">
                        {(
                            [
                                { value: 'offline' as const, label: 'Offline', Icon: MapPin },
                                { value: 'online' as const, label: 'Online', Icon: Video },
                            ] as const
                        ).map((mode) => {
                            const selected = form.data.meeting_mode === mode.value;
                            return (
                                <button
                                    key={mode.value}
                                    type="button"
                                    onClick={() => {
                                        form.setData('meeting_mode', mode.value);
                                        setActiveEditor(null);
                                    }}
                                    className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border text-sm font-medium transition-colors ${
                                        selected
                                            ? 'border-primary bg-accent/60 text-primary'
                                            : 'border-border bg-card text-ink hover:bg-secondary/50'
                                    }`}
                                >
                                    <mode.Icon className="h-5 w-5" />
                                    <span>{mode.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Editor Sheet: Location / Link */}
            <Dialog
                open={activeEditor === 'location'}
                onOpenChange={(open) => !open && setActiveEditor(null)}
            >
                <DialogContent mobileSheet className="sm:max-w-sm">
                    <DialogHeader className="text-left">
                        <DialogTitle>
                            {form.data.meeting_mode === 'offline'
                                ? 'Tempat / Lokasi Rapat'
                                : 'Link Meeting (Opsional)'}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2 py-2">
                        <Label htmlFor="sheet-im-location">
                            {form.data.meeting_mode === 'offline' ? 'Alamat atau ruangan' : 'URL rapat'}
                        </Label>
                        <Input
                            id="sheet-im-location"
                            value={form.data.location_or_link}
                            onChange={(e) => form.setData('location_or_link', e.target.value)}
                            placeholder={
                                form.data.meeting_mode === 'offline'
                                    ? 'Contoh: Basecamp History Maker / Ruang Rapat'
                                    : 'Contoh: https://meet.google.com/...'
                            }
                            className="h-11 text-base sm:text-sm"
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            onClick={() => setActiveEditor(null)}
                            className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            Selesai
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
