import { Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    KeyRound,
    Pencil,
    Plus,
    UserMinus,
    UserPlus,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { AccountLinkShareModal } from '@/components/shared/AccountLinkShareModal';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { LeaderCandidatePicker } from '@/components/shared/LeaderCandidatePicker';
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
import { FC_COLOR_OPTIONS, getFcColor } from '@/lib/fc-colors';
import type {
    ActivationInvitePayload,
    CandidateLeaderOption,
    FcColorToken,
    LeaderSummary,
    SharedData,
    WilayahListItem,
} from '@/types';

interface WilayahManagerSectionProps {
    wilayahs: WilayahListItem[];
    eligibleWilayahLeaders: CandidateLeaderOption[];
}

export function WilayahManagerSection({
    wilayahs = [],
    eligibleWilayahLeaders = [],
}: WilayahManagerSectionProps): React.ReactElement {
    const { flash } = usePage<SharedData>().props;
    const [createOpen, setCreateOpen] = React.useState(false);
    const [editing, setEditing] = React.useState<WilayahListItem | null>(null);
    const [assignWilayah, setAssignWilayah] = React.useState<WilayahListItem | null>(null);
    const [resetTarget, setResetTarget] = React.useState<{
        wilayah: WilayahListItem;
        leader: LeaderSummary;
    } | null>(null);
    const [creatingResetLink, setCreatingResetLink] = React.useState(false);
    const [inviteModal, setInviteModal] = React.useState<ActivationInvitePayload | null>(null);
    const [revokeTarget, setRevokeTarget] = React.useState<{
        wilayah: WilayahListItem;
        leader: LeaderSummary;
    } | null>(null);
    const [revoking, setRevoking] = React.useState(false);

    React.useEffect(() => {
        if (flash?.activationInvite) {
            setInviteModal(flash.activationInvite);
        }
    }, [flash?.activationInvite]);

    const createForm = useForm({
        name: '',
        region: '',
        color_token: 'indigo' as FcColorToken,
        initial_leader_id: '',
    });

    const editForm = useForm({
        name: '',
        region: '',
        color_token: 'indigo' as FcColorToken,
        is_active: true,
    });

    const assignForm = useForm({
        leader_id: '',
    });

    const openEdit = (w: WilayahListItem): void => {
        setEditing(w);
        editForm.setData({
            name: w.name,
            region: w.region ?? '',
            color_token: w.color_token,
            is_active: w.is_active,
        });
        editForm.clearErrors();
    };

    const handleCreate = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        createForm.post(route('head.wilayahs.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const handleUpdate = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (!editing) return;
        editForm.patch(route('head.wilayahs.update', editing.id), {
            preserveScroll: true,
            onSuccess: () => setEditing(null),
        });
    };

    const handleAssignLeader = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (!assignWilayah) return;
        assignForm.post(route('head.wilayahs.leaders.assign', assignWilayah.id), {
            preserveScroll: true,
            onSuccess: () => {
                setAssignWilayah(null);
                assignForm.reset();
            },
        });
    };

    const handleRevokeLeader = (w: WilayahListItem, leader: LeaderSummary): void => {
        setRevokeTarget({ wilayah: w, leader });
    };

    const confirmRevokeLeader = (): void => {
        if (!revokeTarget) return;
        setRevoking(true);
        router.delete(
            route('head.wilayahs.leaders.revoke', {
                wilayah: revokeTarget.wilayah.id,
                leader: revokeTarget.leader.id,
            }),
            {
                preserveScroll: true,
                onFinish: () => {
                    setRevoking(false);
                    setRevokeTarget(null);
                },
            },
        );
    };

    const confirmCreateResetLink = (): void => {
        if (!resetTarget) return;
        setCreatingResetLink(true);
        router.post(
            route('head.wilayahs.leaders.reset-password', {
                wilayah: resetTarget.wilayah.id,
                leader: resetTarget.leader.id,
            }),
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setCreatingResetLink(false);
                    setResetTarget(null);
                },
            },
        );
    };

    return (
        <section className="space-y-5 border-t border-border/80 pt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-medium text-muted-foreground">
                        Struktur departemen
                    </p>
                    <h2 className="font-heading text-lg font-semibold text-ink">
                        Buat &amp; Kelola Wilayah FC
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Kandidat Leader Wilayah wajib pernah atau sedang menjabat Leader Rayon FC
                    </p>
                </div>

                <Button
                    type="button"
                    onClick={() => {
                        createForm.clearErrors();
                        setCreateOpen(true);
                    }}
                    className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:h-10 sm:w-auto"
                >
                    <Plus className="h-4 w-4" />
                    <span>Buat Wilayah Baru</span>
                </Button>
            </div>

            <div className="divide-y divide-border/70 border-t border-border/70">
                {wilayahs.map((w) => {
                    const color = getFcColor(w.color_token);

                    return (
                        <div
                            key={w.id}
                            className="flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between"
                        >
                            <div className="min-w-0 space-y-2">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dot}`} />
                                    <span className="font-heading text-sm font-semibold text-ink">
                                        {w.name}
                                    </span>
                                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                                        {w.code}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                w.is_active ? 'bg-emerald-500' : 'bg-muted-foreground'
                                            }`}
                                        />
                                        {w.is_active ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                    {w.region && <span>{w.region}</span>}
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums text-foreground">
                                        {w.rayons_count} Rayon · {w.members_count} Anggota · {w.participants_count} Tamu
                                    </span>
                                </div>

                                <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                                    {w.leaders.length === 0 ? (
                                        <span className="text-xs text-amber-700 dark:text-amber-400">
                                            Belum ada Leader Wilayah FC terhubung
                                        </span>
                                    ) : (
                                        w.leaders.map((leader) => (
                                            <div
                                                key={leader.id}
                                                className="flex w-full items-center justify-between gap-2 rounded-lg bg-secondary px-3 py-1.5 text-xs text-foreground sm:w-auto sm:py-1"
                                            >
                                                <div className="min-w-0">
                                                    <span className="font-medium text-ink">
                                                        {leader.name}
                                                    </span>
                                                    <span className="ml-1.5 font-mono text-xs tabular-nums text-muted-foreground">
                                                        ({leader.member_code})
                                                    </span>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setResetTarget({ wilayah: w, leader });
                                                        }}
                                                        title={`Reset kata sandi ${leader.name}`}
                                                        aria-label={`Reset kata sandi ${leader.name}`}
                                                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent/70 hover:text-ink sm:h-8 sm:w-8"
                                                    >
                                                        <KeyRound className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRevokeLeader(w, leader)}
                                                        title={`Cabut peran Leader Wilayah ${leader.name}`}
                                                        aria-label={`Cabut peran Leader Wilayah ${leader.name}`}
                                                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 sm:h-8 sm:w-8"
                                                    >
                                                        <UserMinus className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        assignForm.reset();
                                        assignForm.clearErrors();
                                        setAssignWilayah(w);
                                    }}
                                    className="min-h-11 rounded-lg bg-card text-xs sm:min-h-9"
                                >
                                    <UserPlus className="h-4 w-4" />
                                    <span>Tugaskan Leader Wilayah</span>
                                </Button>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openEdit(w)}
                                    className="min-h-11 rounded-lg text-xs text-muted-foreground hover:bg-secondary sm:min-h-9"
                                >
                                    <Pencil className="h-4 w-4" />
                                    <span>Edit</span>
                                </Button>

                                <Link
                                    href={route('wilayah.dashboard', { wilayah_id: w.id })}
                                    className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-medium text-primary transition-colors duration-150 hover:bg-accent sm:min-h-9"
                                >
                                    <span>Kelola Rayon</span>
                                    <ArrowUpRight className="h-4 w-4" />
                                </Link>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Modal: Create Wilayah */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Buat Wilayah FC Baru</DialogTitle>
                        <DialogDescription>
                            Tambahkan wilayah baru. Penugasan Leader Wilayah FC hanya dapat memilih anggota yang pernah atau sedang menjadi Leader Rayon FC.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="w-name">Nama Wilayah</Label>
                            <Input
                                id="w-name"
                                required
                                value={createForm.data.name}
                                onChange={(e) => createForm.setData('name', e.target.value)}
                                placeholder="Wilayah 9 — Ungaran"
                                className="text-base sm:text-sm"
                            />
                            <InputError message={createForm.errors.name} />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="w-region">Cakupan Daerah</Label>
                                <Input
                                    id="w-region"
                                    value={createForm.data.region}
                                    onChange={(e) => createForm.setData('region', e.target.value)}
                                    placeholder="Ungaran & Bergas"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="w-color">Warna Kalender</Label>
                                <select
                                    id="w-color"
                                    value={createForm.data.color_token}
                                    onChange={(e) =>
                                        createForm.setData('color_token', e.target.value as FcColorToken)
                                    }
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground sm:h-10 sm:text-sm"
                                >
                                    {FC_COLOR_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="w-leader">Leader Wilayah FC Awal (Opsional)</Label>
                            <LeaderCandidatePicker
                                id="w-leader"
                                candidates={eligibleWilayahLeaders}
                                value={createForm.data.initial_leader_id}
                                onChange={(nextId) =>
                                    createForm.setData('initial_leader_id', nextId)
                                }
                                allowEmpty
                                emptyLabel="Pilih nanti / kosongkan"
                                placeholder="Cari nama atau ID anggota..."
                            />
                            <p className="text-xs text-muted-foreground">
                                Hanya menampilkan anggota dengan riwayat Leader Rayon FC. Untuk data lama, konfirmasi riwayat tersebut melalui halaman Anggota (/members).
                            </p>
                            <InputError message={createForm.errors.initial_leader_id} />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={createForm.processing}>
                                Simpan Wilayah
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal: Edit Wilayah */}
            <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit {editing?.name}</DialogTitle>
                        <DialogDescription>
                            Perbarui informasi wilayah dan status keaktifan.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleUpdate} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="ew-name">Nama Wilayah</Label>
                            <Input
                                id="ew-name"
                                required
                                value={editForm.data.name}
                                onChange={(e) => editForm.setData('name', e.target.value)}
                                className="text-base sm:text-sm"
                            />
                            <InputError message={editForm.errors.name} />
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="ew-region">Cakupan Daerah</Label>
                                <Input
                                    id="ew-region"
                                    value={editForm.data.region}
                                    onChange={(e) => editForm.setData('region', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ew-color">Warna Kalender</Label>
                                <select
                                    id="ew-color"
                                    value={editForm.data.color_token}
                                    onChange={(e) =>
                                        editForm.setData('color_token', e.target.value as FcColorToken)
                                    }
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground sm:h-10 sm:text-sm"
                                >
                                    {FC_COLOR_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                            <Checkbox
                                checked={editForm.data.is_active}
                                onCheckedChange={(checked) => editForm.setData('is_active', Boolean(checked))}
                            />
                            <span>Status Wilayah Aktif</span>
                        </label>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={editForm.processing}>
                                Simpan Perubahan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal: Assign Leader Wilayah FC */}
            <Dialog open={assignWilayah !== null} onOpenChange={(open) => !open && setAssignWilayah(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Tugaskan Leader Wilayah</DialogTitle>
                        <DialogDescription>
                            Pilih kandidat untuk <strong>{assignWilayah?.name}</strong>. Hanya anggota dengan riwayat pernah menjabat Leader Rayon FC yang memenuhi syarat.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAssignLeader} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="assign-w-leader">Kandidat Leader Wilayah FC</Label>
                            <LeaderCandidatePicker
                                id="assign-w-leader"
                                candidates={eligibleWilayahLeaders}
                                value={assignForm.data.leader_id}
                                onChange={(nextId) => assignForm.setData('leader_id', nextId)}
                                allowEmpty={false}
                                placeholder="Cari nama atau ID anggota..."
                            />
                            <InputError message={assignForm.errors.leader_id} />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setAssignWilayah(null)}>
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={assignForm.processing || !assignForm.data.leader_id}
                            >
                                Tugaskan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AccountLinkShareModal
                invite={inviteModal}
                onClose={() => setInviteModal(null)}
            />

            <ConfirmDialog
                open={resetTarget !== null}
                onOpenChange={(open) => !open && setResetTarget(null)}
                title="Buat Link Reset Kata Sandi?"
                description={`Buat tautan reset kata sandi sekali pakai (berlaku 1 jam) untuk Leader Wilayah ${resetTarget?.leader.name ?? ''} (${resetTarget?.leader.member_code ?? ''})? Kata sandi lama tetap aktif sampai reset selesai.`}
                confirmLabel="Buat Link Reset"
                processing={creatingResetLink}
                onConfirm={confirmCreateResetLink}
            />

            <ConfirmDialog
                open={revokeTarget !== null}
                onOpenChange={(open) => !open && setRevokeTarget(null)}
                title="Cabut Peran Leader Wilayah FC?"
                description={`Cabut peran Leader Wilayah FC dari ${revokeTarget?.leader.name ?? ''} pada ${revokeTarget?.wilayah.name ?? ''}?`}
                confirmLabel="Ya, Cabut Peran"
                destructive
                processing={revoking}
                onConfirm={confirmRevokeLeader}
            />
        </section>
    );
}
