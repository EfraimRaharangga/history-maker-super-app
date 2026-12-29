import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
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
import type { HomeBannerAdminItem } from '@/types';

interface HeadBannersProps {
    banners: HomeBannerAdminItem[];
    maxActiveBanners: number;
}

export default function HeadBanners({
    banners = [],
    maxActiveBanners,
}: HeadBannersProps): React.ReactElement {
    const [dialogOpen, setDialogOpen] = React.useState(false);
    const [editing, setEditing] = React.useState<HomeBannerAdminItem | null>(null);
    const [deletingBanner, setDeletingBanner] = React.useState<HomeBannerAdminItem | null>(null);
    const [deleting, setDeleting] = React.useState(false);

    const form = useForm({
        title: '',
        link_url: '',
        sort_order: 0,
        is_active: true,
        starts_at: '',
        ends_at: '',
        image: null as File | null,
    });

    const openCreate = (): void => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        form.setData({
            title: '',
            link_url: '',
            sort_order: banners.length,
            is_active: true,
            starts_at: '',
            ends_at: '',
            image: null,
        });
        setDialogOpen(true);
    };

    const openEdit = (banner: HomeBannerAdminItem): void => {
        setEditing(banner);
        form.clearErrors();
        form.setData({
            title: banner.title ?? '',
            link_url: banner.link_url ?? '',
            sort_order: banner.sort_order,
            is_active: banner.is_active,
            starts_at: banner.starts_at_input,
            ends_at: banner.ends_at_input,
            image: null,
        });
        setDialogOpen(true);
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        const url = editing
            ? route('head.banners.update', editing.id)
            : route('head.banners.store');

        form.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setDialogOpen(false);
                setEditing(null);
                form.reset();
            },
        });
    };

    const confirmDelete = (): void => {
        if (!deletingBanner) return;
        setDeleting(true);
        router.delete(route('head.banners.destroy', deletingBanner.id), {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeletingBanner(null);
            },
        });
    };

    const activeCount = banners.filter((b) => b.is_currently_visible).length;

    return (
        <AuthenticatedLayout contextLabel="Head Depart FC">
            <Head title="Kelola Banner Home" />

            <div className="space-y-6">
                <Link
                    href={route('home.index')}
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary sm:text-xs"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Kembali ke Home</span>
                </Link>

                <PageHeader
                    eyebrow="Head Depart FC"
                    title="Kelola Banner Home"
                    description={`Maksimal ${maxActiveBanners} banner aktif teratas yang ditampilkan di carousel halaman Home. Gambar otomatis dikompres < 300KB.`}
                    actions={
                        <Button
                            type="button"
                            onClick={openCreate}
                            className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:h-10 sm:w-auto"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Tambah Banner</span>
                        </Button>
                    }
                />

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border/80 pb-3 text-xs tabular-nums text-muted-foreground">
                    <span>
                        Total Banner: <strong className="font-mono text-ink">{banners.length}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                        Tayang Saat Ini:{' '}
                        <strong className="font-mono text-emerald-700 dark:text-emerald-400">{activeCount}</strong>
                    </span>
                </div>

                {banners.length === 0 ? (
                    <EmptyState
                        title="Belum ada banner Home"
                        description="Carousel di halaman Home otomatis tersembunyi sampai Anda menambahkan minimal satu banner aktif."
                    />
                ) : (
                    <div className="divide-y divide-border/80 border-t border-border/80">
                        {banners.map((banner) => {
                            const statusLabel = banner.is_currently_visible
                                ? 'Tayang'
                                : banner.is_active
                                  ? 'Terjadwal'
                                  : 'Nonaktif';
                            const statusDot = banner.is_currently_visible
                                ? 'bg-emerald-500'
                                : banner.is_active
                                  ? 'bg-amber-500'
                                  : 'bg-muted-foreground';

                            return (
                                <div
                                    key={banner.id}
                                    className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
                                        <div className="aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-border bg-secondary sm:w-44">
                                            <img
                                                src={banner.image_url}
                                                alt={banner.title ?? 'Banner'}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                                                    <span
                                                        className={`h-1.5 w-1.5 rounded-full ${statusDot}`}
                                                    />
                                                    {statusLabel}
                                                </span>
                                                <span aria-hidden="true">·</span>
                                                <span className="font-mono tabular-nums">
                                                    Urutan {banner.sort_order}
                                                </span>
                                            </div>
                                            <h3 className="truncate font-heading text-sm font-semibold text-ink">
                                                {banner.title ?? '(Tanpa judul)'}
                                            </h3>
                                            <p className="text-xs text-muted-foreground">
                                                {banner.schedule_label}
                                            </p>
                                            {banner.link_url && (
                                                <p className="inline-flex max-w-full items-center gap-1 truncate font-mono text-xs text-primary">
                                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                                    <span className="truncate">{banner.link_url}</span>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => openEdit(banner)}
                                            className="h-10 rounded-lg bg-card sm:h-9"
                                        >
                                            <Pencil className="h-4 w-4" />
                                            <span>Edit</span>
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setDeletingBanner(banner)}
                                            className="h-10 rounded-lg text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 sm:h-9"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                            <span>Hapus</span>
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl p-5 sm:max-w-lg sm:p-6">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Banner' : 'Tambah Banner Baru'}</DialogTitle>
                        <DialogDescription>
                            Gunakan rasio landscape 16:9. Gambar akan dikompres otomatis di bawah 300KB.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="banner-image">
                                Gambar Banner {editing ? '(Kosongkan jika tidak diganti)' : ''}
                            </Label>
                            <Input
                                id="banner-image"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                required={!editing}
                                onChange={(e) =>
                                    form.setData('image', e.target.files?.[0] ?? null)
                                }
                            />
                            <InputError message={form.errors.image} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="banner-title">Judul Singkat (Opsional)</Label>
                            <Input
                                id="banner-title"
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                                placeholder="Contoh: Ibadah Thrive Akhir Bulan"
                                className="text-base sm:text-sm"
                            />
                            <InputError message={form.errors.title} />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="banner-link">Tautan (Opsional)</Label>
                                <Input
                                    id="banner-link"
                                    value={form.data.link_url}
                                    onChange={(e) => form.setData('link_url', e.target.value)}
                                    placeholder="/events/all atau https://..."
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.link_url} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="banner-order">Urutan</Label>
                                <Input
                                    id="banner-order"
                                    type="number"
                                    min={0}
                                    max={999}
                                    value={form.data.sort_order}
                                    onChange={(e) =>
                                        form.setData('sort_order', Number(e.target.value || 0))
                                    }
                                    className="font-mono text-base sm:text-sm"
                                />
                                <InputError message={form.errors.sort_order} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="banner-starts">Mulai Tayang (Opsional)</Label>
                                <Input
                                    id="banner-starts"
                                    type="datetime-local"
                                    value={form.data.starts_at}
                                    onChange={(e) => form.setData('starts_at', e.target.value)}
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.starts_at} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="banner-ends">Selesai Tayang (Opsional)</Label>
                                <Input
                                    id="banner-ends"
                                    type="datetime-local"
                                    value={form.data.ends_at}
                                    onChange={(e) => form.setData('ends_at', e.target.value)}
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.ends_at} />
                            </div>
                        </div>

                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-foreground">
                            <Checkbox
                                checked={form.data.is_active}
                                onCheckedChange={(checked) =>
                                    form.setData('is_active', Boolean(checked))
                                }
                            />
                            <span>Banner aktif</span>
                        </label>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDialogOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing
                                    ? 'Menyimpan...'
                                    : editing
                                      ? 'Simpan Perubahan'
                                      : 'Tambah Banner'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={deletingBanner !== null}
                onOpenChange={(open) => !open && setDeletingBanner(null)}
                title="Hapus Banner Ini?"
                description={`Banner "${deletingBanner?.title ?? 'tanpa judul'}" dan berkas gambarnya akan dihapus permanen.`}
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={confirmDelete}
            />
        </AuthenticatedLayout>
    );
}
