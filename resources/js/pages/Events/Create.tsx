import { Head, Link, useForm } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
    ArrowLeft,
    CalendarClock,
    ChevronDown,
    ChevronRight,
    ImagePlus,
    MapPin,
    Pencil,
    Tag,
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
import type { EventTypeItem } from '@/types';

interface EventCreateProps {
    familyCareName: string;
    activeEventTypes: EventTypeItem[];
}

type ActiveEditor = 'schedule' | 'type' | 'location' | null;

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

export default function EventCreate({
    familyCareName,
    activeEventTypes = [],
}: EventCreateProps): React.ReactElement {
    const minDateTime = React.useMemo(() => getLocalMinDateTime(), []);
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const [posterPreviewUrl, setPosterPreviewUrl] = React.useState<string | null>(null);
    const [activeEditor, setActiveEditor] = React.useState<ActiveEditor>(null);
    const [showOptional, setShowOptional] = React.useState(false);

    const form = useForm({
        title: '',
        event_type_id: activeEventTypes[0]?.id ?? '',
        scheduled_at: '',
        location: '',
        description: '',
        gdrive_archive_url: '',
        poster: null as File | null,
    });

    React.useEffect(() => {
        if (!form.data.poster) {
            setPosterPreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(form.data.poster);
        setPosterPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [form.data.poster]);

    const selectedTypeName =
        activeEventTypes.find((t) => t.id === form.data.event_type_id)?.name ?? 'Pilih jenis acara';

    const canSubmit =
        !form.processing &&
        form.data.title.trim() !== '' &&
        form.data.event_type_id !== '' &&
        form.data.scheduled_at !== '';

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        form.post(route('events.store'), {
            forceFormData: true,
            onError: (errors) => {
                if (errors.scheduled_at) setActiveEditor('schedule');
                else if (errors.event_type_id) setActiveEditor('type');
                else if (errors.location) setActiveEditor('location');
                else if (errors.description || errors.gdrive_archive_url) setShowOptional(true);
            },
        });
    };

    return (
        <AuthenticatedLayout contextLabel={familyCareName}>
            <Head title="Buat Acara FC" />

            <form onSubmit={handleSubmit} className="mx-auto flex max-w-2xl flex-col pb-24">
                {/* Header */}
                <div className="mb-5 flex items-center gap-2">
                    <Link
                        href={route('events.index')}
                        aria-label="Kembali ke Daftar Acara"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-ink"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <div className="min-w-0">
                        <h1 className="font-heading text-xl font-semibold text-ink">
                            Buat Acara FC
                        </h1>
                        <p className="truncate text-xs text-muted-foreground">{familyCareName}</p>
                    </div>
                </div>

                {/* Top Horizontal Row: Compact Poster Picker + Borderless Title */}
                <div className="flex items-start gap-4 border-b border-border pb-6">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => form.setData('poster', e.target.files?.[0] ?? null)}
                    />
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="relative flex w-24 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-border bg-secondary text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aspect-4/5"
                    >
                        {posterPreviewUrl ? (
                            <>
                                <img
                                    src={posterPreviewUrl}
                                    alt="Preview poster"
                                    className="h-full w-full object-cover"
                                />
                                <span className="absolute right-1.5 bottom-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-ink/80 text-white">
                                    <Pencil className="h-3.5 w-3.5" />
                                </span>
                            </>
                        ) : (
                            <>
                                <ImagePlus className="h-5 w-5" />
                                <span className="text-xs font-medium">Poster</span>
                            </>
                        )}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                        <label htmlFor="create-ev-title" className="sr-only">
                            Judul Acara
                        </label>
                        <textarea
                            id="create-ev-title"
                            required
                            rows={3}
                            maxLength={160}
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="Tulis judul acara FC..."
                            className="w-full resize-none bg-transparent font-heading text-lg font-semibold leading-snug text-ink placeholder:text-muted-foreground/80 focus:outline-none"
                        />
                        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span>Status awal: Draft</span>
                            <span className="font-mono tabular-nums">
                                {form.data.title.length}/160
                            </span>
                        </div>
                        <InputError message={form.errors.title} />
                        <InputError message={form.errors.poster} />
                    </div>
                </div>

                {/* Middle Required Rows (Hairline Dividers) */}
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

                    <button
                        type="button"
                        onClick={() => setActiveEditor('type')}
                        className="flex min-h-16 w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <div className="flex min-w-0 items-center gap-3.5">
                            <Tag className="h-5 w-5 shrink-0 text-primary" />
                            <div className="min-w-0">
                                <div className="text-xs text-muted-foreground">Jenis Acara</div>
                                <div className="truncate text-sm font-medium text-ink">
                                    {selectedTypeName}
                                </div>
                                <InputError message={form.errors.event_type_id} />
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
                            <MapPin className="h-5 w-5 shrink-0 text-primary" />
                            <div className="min-w-0">
                                <div className="text-xs text-muted-foreground">Lokasi</div>
                                <div
                                    className={`truncate text-sm font-medium ${
                                        form.data.location ? 'text-ink' : 'text-muted-foreground'
                                    }`}
                                >
                                    {form.data.location || 'Basecamp History Maker (default)'}
                                </div>
                                <InputError message={form.errors.location} />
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
                        <div className="space-y-4 pb-5">
                            <div className="space-y-1.5">
                                <Label htmlFor="create-ev-desc">Deskripsi</Label>
                                <textarea
                                    id="create-ev-desc"
                                    rows={4}
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                    placeholder="Tuliskan keterangan acara, dresscode, atau pesan untuk anggota..."
                                    className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                                />
                                <InputError message={form.errors.description} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="create-ev-drive">
                                    Tautan Arsip Google Drive
                                </Label>
                                <Input
                                    id="create-ev-drive"
                                    type="url"
                                    value={form.data.gdrive_archive_url}
                                    onChange={(e) =>
                                        form.setData('gdrive_archive_url', e.target.value)
                                    }
                                    placeholder="https://drive.google.com/..."
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.gdrive_archive_url} />
                            </div>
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
                        <DialogTitle>Tanggal &amp; Jam Acara</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2 py-2">
                        <Label htmlFor="sheet-ev-date">Waktu pelaksanaan</Label>
                        <Input
                            id="sheet-ev-date"
                            type="datetime-local"
                            min={minDateTime}
                            value={form.data.scheduled_at}
                            onChange={(e) => form.setData('scheduled_at', e.target.value)}
                            className="h-11 text-base sm:text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                            Jadwal acara baru tidak boleh di masa lalu.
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

            {/* Editor Sheet: Event Type */}
            <Dialog
                open={activeEditor === 'type'}
                onOpenChange={(open) => !open && setActiveEditor(null)}
            >
                <DialogContent mobileSheet className="sm:max-w-sm">
                    <DialogHeader className="text-left">
                        <DialogTitle>Pilih Jenis Acara</DialogTitle>
                    </DialogHeader>
                    <div className="divide-y divide-border/80">
                        {activeEventTypes.map((t) => {
                            const selected = form.data.event_type_id === t.id;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => {
                                        form.setData('event_type_id', t.id);
                                        setActiveEditor(null);
                                    }}
                                    className={`flex min-h-12 w-full items-center justify-between px-2 text-left text-sm ${
                                        selected ? 'font-semibold text-primary' : 'text-ink'
                                    }`}
                                >
                                    <span>{t.name}</span>
                                    {selected && (
                                        <span className="h-2 w-2 rounded-full bg-primary" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Editor Sheet: Location */}
            <Dialog
                open={activeEditor === 'location'}
                onOpenChange={(open) => !open && setActiveEditor(null)}
            >
                <DialogContent mobileSheet className="sm:max-w-sm">
                    <DialogHeader className="text-left">
                        <DialogTitle>Lokasi Acara</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2 py-2">
                        <Label htmlFor="sheet-ev-location">Tempat / alamat</Label>
                        <Input
                            id="sheet-ev-location"
                            value={form.data.location}
                            onChange={(e) => form.setData('location', e.target.value)}
                            placeholder="Basecamp History Maker / Rumah anggota"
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
