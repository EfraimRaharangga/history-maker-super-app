import { router, useForm } from '@inertiajs/react';
import { ImagePlus, Lock, Save, Trash2 } from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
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
import type { EventDetailData, EventTypeItem } from '@/types';

interface ManageEventTabProps {
    event: EventDetailData;
    eventTypes: EventTypeItem[];
    maxHighlightPhotos: number;
}

export function ManageEventTab({
    event,
    eventTypes = [],
    maxHighlightPhotos,
}: ManageEventTabProps): React.ReactElement {
    const isLocked = event.status === 'done' || event.is_locked;
    const [confirmDoneOpen, setConfirmDoneOpen] = React.useState(false);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
    const [deleting, setDeleting] = React.useState(false);

    const form = useForm({
        title: event.title,
        event_type_id: event.event_type_id ?? eventTypes[0]?.id ?? '',
        status: event.status,
        scheduled_at: event.scheduled_at_input,
        duration_minutes: event.duration_minutes,
        location: event.location ?? '',
        description: event.description ?? '',
        gdrive_archive_url: event.gdrive_archive_url ?? '',
        devotion_title: event.devotion_title ?? '',
        devotion_verses_text: (event.devotion_verses ?? []).join(', '),
        devotion_content: event.devotion_content ?? '',
        poster: null as File | null,
        remove_poster: false,
    });

    const photoForm = useForm({
        photos: [] as File[],
    });

    const submitUpdate = (): void => {
        const verses = form.data.devotion_verses_text
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);

        form.transform((data) => ({
            title: data.title,
            event_type_id: data.event_type_id,
            status: data.status,
            scheduled_at: data.scheduled_at,
            duration_minutes: data.duration_minutes,
            location: data.location,
            description: data.description,
            gdrive_archive_url: data.gdrive_archive_url,
            devotion_title: data.devotion_title,
            devotion_verses: verses,
            devotion_content: data.devotion_content,
            poster: data.poster,
            remove_poster: data.remove_poster ? '1' : '0',
        }));

        form.post(route('events.update.post', event.id), {
            forceFormData: true,
            preserveScroll: true,
            onFinish: () => setConfirmDoneOpen(false),
        });
    };

    const handleUpdate = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (isLocked) return;
        if (form.data.status === 'done' && event.status !== 'done') {
            setConfirmDoneOpen(true);
            return;
        }
        submitUpdate();
    };

    const handleUploadPhotos = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (isLocked || photoForm.data.photos.length === 0) return;
        photoForm.post(route('events.photos.store', event.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => photoForm.reset(),
        });
    };

    const handleDeleteEvent = (): void => {
        if (isLocked) return;
        setConfirmDeleteOpen(true);
    };

    const confirmDeleteEvent = (): void => {
        setDeleting(true);
        router.delete(route('events.destroy', event.id), {
            onFinish: () => {
                setDeleting(false);
                setConfirmDeleteOpen(false);
            },
        });
    };

    return (
        <div className="space-y-10">
            {isLocked && (
                <div className="flex items-start gap-2.5 rounded-xl bg-secondary px-4 py-3 text-xs text-muted-foreground">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <span>
                        Acara sudah berstatus <strong>Done</strong> dan terkunci permanen. Perubahan detail, foto, maupun penghapusan tidak lagi diizinkan.
                    </span>
                </div>
            )}

            <form onSubmit={handleUpdate} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="me-title">Judul Acara</Label>
                        <Input
                            id="me-title"
                            required
                            disabled={isLocked}
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            className="bg-card text-base sm:text-sm"
                        />
                        <InputError message={form.errors.title} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="me-type">Jenis Acara</Label>
                        <select
                            id="me-type"
                            disabled={isLocked}
                            value={form.data.event_type_id}
                            onChange={(e) => form.setData('event_type_id', e.target.value)}
                            className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground disabled:opacity-60 sm:h-10 sm:text-sm"
                        >
                            {eventTypes.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.name}
                                </option>
                            ))}
                        </select>
                        <InputError message={form.errors.event_type_id} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="me-status">Status Acara</Label>
                        <select
                            id="me-status"
                            disabled={isLocked}
                            value={form.data.status}
                            onChange={(e) =>
                                form.setData('status', e.target.value as EventDetailData['status'])
                            }
                            className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground disabled:opacity-60 sm:h-10 sm:text-sm"
                        >
                            <option value="draft">Draft</option>
                            <option value="published">Published</option>
                            <option value="done">Done</option>
                        </select>
                        <InputError message={form.errors.status} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="me-date">Tanggal &amp; Jam</Label>
                        <Input
                            id="me-date"
                            type="datetime-local"
                            required
                            disabled={isLocked}
                            value={form.data.scheduled_at}
                            onChange={(e) => form.setData('scheduled_at', e.target.value)}
                            className="bg-card text-base sm:text-sm"
                        />
                        <InputError message={form.errors.scheduled_at} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="me-location">Lokasi</Label>
                        <Input
                            id="me-location"
                            disabled={isLocked}
                            value={form.data.location}
                            onChange={(e) => form.setData('location', e.target.value)}
                            className="bg-card text-base sm:text-sm"
                        />
                        <InputError message={form.errors.location} />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="me-desc">Deskripsi Acara</Label>
                    <textarea
                        id="me-desc"
                        rows={3}
                        disabled={isLocked}
                        value={form.data.description}
                        onChange={(e) => form.setData('description', e.target.value)}
                        className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground disabled:opacity-60 sm:text-sm"
                    />
                    <InputError message={form.errors.description} />
                </div>

                <div className="space-y-3 rounded-xl bg-secondary/85 p-4">
                    <h4 className="font-heading text-sm font-semibold text-ink">
                        Catatan Renungan / Firman (Tampil ke Member FC)
                    </h4>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="me-dev-title">Tema Renungan</Label>
                            <Input
                                id="me-dev-title"
                                disabled={isLocked}
                                value={form.data.devotion_title}
                                onChange={(e) => form.setData('devotion_title', e.target.value)}
                                className="bg-card text-base sm:text-sm"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="me-dev-verses">Ayat Alkitab (pisahkan koma)</Label>
                            <Input
                                id="me-dev-verses"
                                disabled={isLocked}
                                value={form.data.devotion_verses_text}
                                onChange={(e) => form.setData('devotion_verses_text', e.target.value)}
                                placeholder="Yohanes 15:5, Kolose 2:7"
                                className="bg-card text-base sm:text-sm"
                            />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="me-dev-content">Ringkasan Firman</Label>
                        <textarea
                            id="me-dev-content"
                            rows={3}
                            disabled={isLocked}
                            value={form.data.devotion_content}
                            onChange={(e) => form.setData('devotion_content', e.target.value)}
                            className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground disabled:opacity-60 sm:text-sm"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="me-gdrive">Link Arsip Google Drive (Opsional)</Label>
                        <Input
                            id="me-gdrive"
                            type="url"
                            disabled={isLocked}
                            value={form.data.gdrive_archive_url}
                            onChange={(e) => form.setData('gdrive_archive_url', e.target.value)}
                            placeholder="https://drive.google.com/..."
                            className="bg-card text-base sm:text-sm"
                        />
                        <InputError message={form.errors.gdrive_archive_url} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="me-poster">Ganti Poster (&lt; 300KB)</Label>
                        <Input
                            id="me-poster"
                            type="file"
                            accept="image/*"
                            disabled={isLocked}
                            onChange={(e) => form.setData('poster', e.target.files?.[0] ?? null)}
                            className="bg-card"
                        />
                        <InputError message={form.errors.poster} />
                    </div>
                </div>

                {!isLocked && (
                    <div className="flex flex-col gap-3 border-t border-border/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-[#6534C4] sm:h-10 sm:w-auto"
                        >
                            <Save className="h-4 w-4" />
                            <span>
                                {form.processing ? 'Menyimpan...' : 'Simpan Perubahan Acara'}
                            </span>
                        </Button>

                        <Button
                            type="button"
                            variant="ghost"
                            onClick={handleDeleteEvent}
                            className="h-11 w-full rounded-lg text-rose-600 hover:bg-rose-50 sm:h-10 sm:w-auto"
                        >
                            <Trash2 className="h-4 w-4" />
                            <span>Hapus Acara</span>
                        </Button>
                    </div>
                )}
            </form>

            {/* Highlight Photos (Published events only, max 4) */}
            <section className="space-y-4 border-t border-border/80 pt-6">
                <div>
                    <h4 className="font-heading text-base font-semibold text-ink">
                        Galeri Highlight ({event.photos.length}/{maxHighlightPhotos})
                    </h4>
                    <p className="text-xs text-muted-foreground">
                        Foto otomatis dikompresi server-side menjadi &lt; 300KB. Unggah foto dokumentasi selagi acara berstatus Published sebelum menandai Done.
                    </p>
                </div>

                {!isLocked &&
                    event.status === 'published' &&
                    event.photos.length < maxHighlightPhotos && (
                        <form onSubmit={handleUploadPhotos} className="flex flex-wrap items-center gap-3">
                            <Input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) =>
                                    photoForm.setData('photos', Array.from(e.target.files ?? []))
                                }
                                className="max-w-sm bg-card"
                            />
                            <Button type="submit" size="sm" disabled={photoForm.processing}>
                                <ImagePlus className="h-4 w-4" />
                                <span>Unggah Foto</span>
                            </Button>
                            <InputError message={photoForm.errors.photos} />
                        </form>
                    )}

                {event.photos.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {event.photos.map((photo) => (
                            <div key={photo.id} className="group relative overflow-hidden rounded-lg">
                                <img
                                    src={photo.url}
                                    alt={photo.caption ?? 'Highlight'}
                                    loading="lazy"
                                    decoding="async"
                                    className="aspect-square w-full object-cover"
                                />
                                {!isLocked && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.delete(
                                                route('events.photos.destroy', {
                                                    event: event.id,
                                                    photo: photo.id,
                                                }),
                                                { preserveScroll: true },
                                            )
                                        }
                                        className="absolute top-2 right-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#23192D]/85 text-white hover:bg-rose-600"
                                        title="Hapus foto"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Confirmation Dialog before marking Done */}
            <Dialog open={confirmDoneOpen} onOpenChange={setConfirmDoneOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Tandai Acara sebagai Done?</DialogTitle>
                        <DialogDescription>
                            Setelah Done, acara, absensi, PIN, dan dokumentasi terkunci permanen dan tidak dapat diubah kembali. Pastikan seluruh catatan renungan, absensi, dan foto highlight sudah lengkap.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setConfirmDoneOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            disabled={form.processing}
                            onClick={submitUpdate}
                            className="bg-primary text-primary-foreground hover:bg-[#6534C4]"
                        >
                            {form.processing ? 'Menyimpan...' : 'Ya, Kunci & Tandai Done'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={confirmDeleteOpen}
                onOpenChange={setConfirmDeleteOpen}
                title="Hapus Acara Ini?"
                description={`Hapus acara "${event.title}" beserta seluruh catatan absensi dan feedback terkait secara permanen?`}
                confirmLabel="Ya, Hapus Acara"
                destructive
                processing={deleting}
                onConfirm={confirmDeleteEvent}
            />
        </div>
    );
}
