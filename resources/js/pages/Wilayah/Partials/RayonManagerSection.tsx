import { Link, router, useForm } from '@inertiajs/react';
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
import { FC_COLOR_OPTIONS, getFcColor } from '@/lib/fc-colors';
import type {
    CandidateLeaderOption,
    FcColorToken,
    LeaderSummary,
    RayonListItem,
} from '@/types';

interface RayonManagerSectionProps {
    wilayahId: string;
    wilayahName: string;
    rayons: RayonListItem[];
    candidateLeaders: CandidateLeaderOption[];
}

export function RayonManagerSection({
    wilayahId,
    wilayahName,
    rayons = [],
    candidateLeaders = [],
}: RayonManagerSectionProps): React.ReactElement {
    const [createOpen, setCreateOpen] = React.useState(false);
    const [editing, setEditing] = React.useState<RayonListItem | null>(null);
    const [assignRayon, setAssignRayon] = React.useState<RayonListItem | null>(null);
    const [resetTarget, setResetTarget] = React.useState<{
        rayon: RayonListItem;
        leader: LeaderSummary;
    } | null>(null);
    const [revokeTarget, setRevokeTarget] = React.useState<{
        rayon: RayonListItem;
        leader: LeaderSummary;
    } | null>(null);
    const [revoking, setRevoking] = React.useState(false);

    const createForm = useForm({
        wilayah_id: wilayahId,
        code: '',
        name: '',
        region: '',
        color_token: 'indigo' as FcColorToken,
        regular_schedule: 'Selasa, Kamis, Sabtu · 19:00 WIB',
        leader_mode: 'existing' as 'none' | 'existing' | 'new',
        existing_leader_id: '',
        new_leader_name: '',
        new_leader_phone: '',
        new_leader_member_code: '',
        new_leader_birth_date: '',
        new_leader_password: '',
    });

    const editForm = useForm({
        code: '',
        name: '',
        region: '',
        color_token: 'indigo' as FcColorToken,
        regular_schedule: '',
        is_active: true,
    });

    const assignForm = useForm({
        leader_mode: 'existing' as 'existing' | 'new',
        existing_leader_id: '',
        new_leader_name: '',
        new_leader_phone: '',
        new_leader_member_code: '',
        new_leader_birth_date: '',
        new_leader_password: '',
    });

    const resetForm = useForm({
        password: '',
        password_confirmation: '',
    });

    React.useEffect(() => {
        createForm.setData('wilayah_id', wilayahId);
    }, [wilayahId]);

    const openEdit = (r: RayonListItem): void => {
        setEditing(r);
        editForm.setData({
            code: r.code,
            name: r.name,
            region: r.region ?? '',
            color_token: r.color_token,
            regular_schedule: r.regular_schedule ?? '',
            is_active: r.is_active,
        });
        editForm.clearErrors();
    };

    const handleCreate = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        createForm.post(route('wilayah.rayons.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setCreateOpen(false);
                createForm.reset('code', 'name', 'region', 'existing_leader_id', 'new_leader_name', 'new_leader_phone', 'new_leader_member_code', 'new_leader_birth_date', 'new_leader_password');
            },
        });
    };

    const handleUpdate = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (!editing) return;
        editForm.patch(route('wilayah.rayons.update', editing.id), {
            preserveScroll: true,
            onSuccess: () => setEditing(null),
        });
    };

    const handleAssignLeader = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (!assignRayon) return;
        assignForm.post(route('wilayah.rayons.leaders.assign', assignRayon.id), {
            preserveScroll: true,
            onSuccess: () => {
                setAssignRayon(null);
                assignForm.reset();
            },
        });
    };

    const handleRevokeLeader = (r: RayonListItem, leader: LeaderSummary): void => {
        setRevokeTarget({ rayon: r, leader });
    };

    const confirmRevokeLeader = (): void => {
        if (!revokeTarget) return;
        setRevoking(true);
        router.delete(
            route('wilayah.rayons.leaders.revoke', {
                rayon: revokeTarget.rayon.id,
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

    const handleResetPassword = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (!resetTarget) return;
        resetForm.post(
            route('wilayah.rayons.leaders.reset-password', {
                rayon: resetTarget.rayon.id,
                leader: resetTarget.leader.id,
            }),
            {
                preserveScroll: true,
                onSuccess: () => {
                    setResetTarget(null);
                    resetForm.reset();
                },
            },
        );
    };

    return (
        <section className="space-y-5 border-t border-border/80 pt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-medium text-muted-foreground">
                        Manajemen rayon
                    </p>
                    <h2 className="font-heading text-lg font-semibold text-ink">
                        Buat &amp; Kelola Rayon FC di {wilayahName}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Promosikan Member FC atau buat akun Leader Rayon FC dengan tanggung jawab setara
                    </p>
                </div>

                <Button
                    type="button"
                    onClick={() => {
                        createForm.clearErrors();
                        setCreateOpen(true);
                    }}
                    className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-[#6534C4] sm:h-10 sm:w-auto"
                >
                    <Plus className="h-4 w-4" />
                    <span>Buat Rayon Baru</span>
                </Button>
            </div>

            <div className="divide-y divide-border/70 border-t border-border/70">
                {rayons.map((r) => {
                    const color = getFcColor(r.color_token);

                    return (
                        <div
                            key={r.id}
                            className="flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between"
                        >
                            <div className="min-w-0 space-y-2">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dot}`} />
                                    <span className="font-heading text-sm font-semibold text-ink">
                                        {r.name}
                                    </span>
                                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                                        {r.code}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                r.is_active ? 'bg-emerald-500' : 'bg-muted-foreground'
                                            }`}
                                        />
                                        {r.is_active ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                    {r.region && <span>{r.region}</span>}
                                    {r.regular_schedule && (
                                        <>
                                            <span aria-hidden="true">·</span>
                                            <span>{r.regular_schedule}</span>
                                        </>
                                    )}
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums text-foreground">
                                        {r.members_count} Anggota · {r.participants_count} Tamu
                                    </span>
                                </div>

                                <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                                    {r.leaders.length === 0 ? (
                                        <span className="text-xs text-amber-700">
                                            Belum ada Leader Rayon terhubung
                                        </span>
                                    ) : (
                                        r.leaders.map((leader) => (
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
                                                            resetForm.reset();
                                                            resetForm.clearErrors();
                                                            setResetTarget({ rayon: r, leader });
                                                        }}
                                                        title={`Reset kata sandi ${leader.name}`}
                                                        aria-label={`Reset kata sandi ${leader.name}`}
                                                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-[#E7DAC9] hover:text-ink sm:h-8 sm:w-8"
                                                    >
                                                        <KeyRound className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRevokeLeader(r, leader)}
                                                        title={`Cabut peran Leader Rayon ${leader.name}`}
                                                        aria-label={`Cabut peran Leader Rayon ${leader.name}`}
                                                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-rose-100 hover:text-rose-700 sm:h-8 sm:w-8"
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
                                        setAssignRayon(r);
                                    }}
                                    className="min-h-11 rounded-lg bg-card text-xs sm:min-h-9"
                                >
                                    <UserPlus className="h-4 w-4" />
                                    <span>Hubungkan Leader Rayon</span>
                                </Button>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openEdit(r)}
                                    className="min-h-11 rounded-lg text-xs text-muted-foreground hover:bg-secondary sm:min-h-9"
                                >
                                    <Pencil className="h-4 w-4" />
                                    <span>Edit</span>
                                </Button>

                                <Link
                                    href={route('lead.dashboard', { fc_id: r.id })}
                                    className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-medium text-primary transition-colors duration-150 hover:bg-accent sm:min-h-9"
                                >
                                    <span>Pantau</span>
                                    <ArrowUpRight className="h-4 w-4" />
                                </Link>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Modal: Create Rayon */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Buat Rayon FC Baru</DialogTitle>
                        <DialogDescription>
                            Tambahkan Rayon FC baru di {wilayahName} dan hubungkan dengan Leader Rayon FC.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="ry-code">Kode</Label>
                                <Input
                                    id="ry-code"
                                    required
                                    value={createForm.data.code}
                                    onChange={(e) => createForm.setData('code', e.target.value)}
                                    placeholder="FC-1C"
                                />
                                <InputError message={createForm.errors.code} />
                            </div>
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="ry-name">Nama Rayon</Label>
                                <Input
                                    id="ry-name"
                                    required
                                    value={createForm.data.name}
                                    onChange={(e) => createForm.setData('name', e.target.value)}
                                    placeholder="Rayon 1C — Tembalang Timur"
                                />
                                <InputError message={createForm.errors.name} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="ry-region">Sub-Area</Label>
                                <Input
                                    id="ry-region"
                                    value={createForm.data.region}
                                    onChange={(e) => createForm.setData('region', e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ry-color">Warna Kalender</Label>
                                <select
                                    id="ry-color"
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
                            <Label htmlFor="ry-schedule">Jadwal Rutin</Label>
                            <Input
                                id="ry-schedule"
                                value={createForm.data.regular_schedule}
                                onChange={(e) =>
                                    createForm.setData('regular_schedule', e.target.value)
                                }
                            />
                        </div>

                        <div className="space-y-3 rounded-xl bg-secondary/85 p-4">
                            <p className="text-xs font-semibold text-ink">
                                Penugasan Leader Rayon FC
                            </p>
                            <div className="grid grid-cols-3 gap-1.5 text-xs">
                                {(['existing', 'new', 'none'] as const).map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        onClick={() => createForm.setData('leader_mode', mode)}
                                        className={`min-h-11 rounded-lg px-2 font-medium transition-colors duration-150 sm:min-h-9 ${
                                            createForm.data.leader_mode === mode
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-card text-muted-foreground'
                                        }`}
                                    >
                                        {mode === 'existing'
                                            ? 'Pilih Member'
                                            : mode === 'new'
                                              ? 'Akun Baru'
                                              : 'Nanti'}
                                    </button>
                                ))}
                            </div>

                            {createForm.data.leader_mode === 'existing' && (
                                <div className="space-y-1.5">
                                    <Label htmlFor="ry-existing-leader">Pilih anggota wilayah ini</Label>
                                    <select
                                        id="ry-existing-leader"
                                        required
                                        value={createForm.data.existing_leader_id}
                                        onChange={(e) =>
                                            createForm.setData('existing_leader_id', e.target.value)
                                        }
                                        className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground sm:h-10 sm:text-sm"
                                    >
                                        <option value="">-- Pilih anggota wilayah ini --</option>
                                        {candidateLeaders.map((cand) => (
                                            <option key={cand.id} value={cand.id}>
                                                {cand.name} ({cand.member_code}) · {cand.roles_label}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={createForm.errors.existing_leader_id} />
                                </div>
                            )}

                            {createForm.data.leader_mode === 'new' && (
                                <div className="space-y-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="ry-new-leader-name">Nama Lengkap Leader Rayon</Label>
                                        <Input
                                            id="ry-new-leader-name"
                                            required
                                            placeholder="Nama Lengkap Leader Rayon"
                                            value={createForm.data.new_leader_name}
                                            onChange={(e) =>
                                                createForm.setData('new_leader_name', e.target.value)
                                            }
                                            className="bg-card"
                                        />
                                        <InputError message={createForm.errors.new_leader_name} />
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="ry-new-leader-phone">No. HP / WhatsApp</Label>
                                            <Input
                                                id="ry-new-leader-phone"
                                                required
                                                placeholder="0812..."
                                                value={createForm.data.new_leader_phone}
                                                onChange={(e) =>
                                                    createForm.setData('new_leader_phone', e.target.value)
                                                }
                                                className="bg-card"
                                            />
                                            <InputError message={createForm.errors.new_leader_phone} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="ry-new-leader-pass">Kata sandi min. 8</Label>
                                            <Input
                                                id="ry-new-leader-pass"
                                                type="password"
                                                required
                                                placeholder="Kata sandi min. 8"
                                                value={createForm.data.new_leader_password}
                                                onChange={(e) =>
                                                    createForm.setData('new_leader_password', e.target.value)
                                                }
                                                className="bg-card"
                                            />
                                            <InputError message={createForm.errors.new_leader_password} />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={createForm.processing}>
                                Simpan Rayon
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal: Edit Rayon */}
            <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit {editing?.name}</DialogTitle>
                        <DialogDescription>Perbarui info dan jadwal rayon.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleUpdate} className="space-y-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="ry-edit-code">Kode</Label>
                                <Input
                                    id="ry-edit-code"
                                    required
                                    value={editForm.data.code}
                                    onChange={(e) => editForm.setData('code', e.target.value)}
                                />
                                <InputError message={editForm.errors.code} />
                            </div>
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="ry-edit-name">Nama Rayon</Label>
                                <Input
                                    id="ry-edit-name"
                                    required
                                    value={editForm.data.name}
                                    onChange={(e) => editForm.setData('name', e.target.value)}
                                />
                                <InputError message={editForm.errors.name} />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ry-edit-region">Sub-Area</Label>
                            <Input
                                id="ry-edit-region"
                                placeholder="Contoh: Tembalang Timur"
                                value={editForm.data.region}
                                onChange={(e) => editForm.setData('region', e.target.value)}
                            />
                            <InputError message={editForm.errors.region} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ry-edit-schedule">Jadwal rutin</Label>
                            <Input
                                id="ry-edit-schedule"
                                placeholder="Jadwal rutin"
                                value={editForm.data.regular_schedule}
                                onChange={(e) => editForm.setData('regular_schedule', e.target.value)}
                            />
                            <InputError message={editForm.errors.regular_schedule} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ry-edit-color">Warna Kalender</Label>
                            <select
                                id="ry-edit-color"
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
                            <InputError message={editForm.errors.color_token} />
                        </div>
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                            <Checkbox
                                checked={editForm.data.is_active}
                                onCheckedChange={(checked) => editForm.setData('is_active', Boolean(checked))}
                            />
                            <span>Status Rayon Aktif</span>
                        </label>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={editForm.processing}>
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal: Assign Leader Rayon */}
            <Dialog open={assignRayon !== null} onOpenChange={(open) => !open && setAssignRayon(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hubungkan Leader Rayon</DialogTitle>
                        <DialogDescription>
                            Promosikan anggota wilayah ini atau buat akun Leader Rayon baru untuk{' '}
                            <strong>{assignRayon?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAssignLeader} className="space-y-4">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            {(['existing', 'new'] as const).map((mode) => (
                                <button
                                    key={mode}
                                    type="button"
                                    onClick={() => assignForm.setData('leader_mode', mode)}
                                    className={`min-h-11 rounded-lg font-medium transition-colors duration-150 sm:min-h-9 ${
                                        assignForm.data.leader_mode === mode
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-secondary text-muted-foreground'
                                    }`}
                                >
                                    {mode === 'existing' ? 'Pilih Member Eksisting' : 'Buat Akun Baru'}
                                </button>
                            ))}
                        </div>

                        {assignForm.data.leader_mode === 'existing' ? (
                            <div className="space-y-1.5">
                                <Label htmlFor="ry-assign-existing">Pilih anggota wilayah ini</Label>
                                <select
                                    id="ry-assign-existing"
                                    required
                                    value={assignForm.data.existing_leader_id}
                                    onChange={(e) =>
                                        assignForm.setData('existing_leader_id', e.target.value)
                                    }
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground sm:h-10 sm:text-sm"
                                >
                                    <option value="">-- Pilih anggota --</option>
                                    {candidateLeaders.map((cand) => (
                                        <option key={cand.id} value={cand.id}>
                                            {cand.name} ({cand.member_code}) · {cand.roles_label}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={assignForm.errors.existing_leader_id} />
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="ry-assign-name">Nama Lengkap</Label>
                                    <Input
                                        id="ry-assign-name"
                                        required
                                        placeholder="Nama Lengkap"
                                        value={assignForm.data.new_leader_name}
                                        onChange={(e) => assignForm.setData('new_leader_name', e.target.value)}
                                    />
                                    <InputError message={assignForm.errors.new_leader_name} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="ry-assign-phone">No. HP / WhatsApp</Label>
                                    <Input
                                        id="ry-assign-phone"
                                        required
                                        placeholder="0812..."
                                        value={assignForm.data.new_leader_phone}
                                        onChange={(e) => assignForm.setData('new_leader_phone', e.target.value)}
                                    />
                                    <InputError message={assignForm.errors.new_leader_phone} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="ry-assign-pass">Kata sandi min. 8</Label>
                                    <Input
                                        id="ry-assign-pass"
                                        type="password"
                                        required
                                        placeholder="Kata sandi min. 8"
                                        value={assignForm.data.new_leader_password}
                                        onChange={(e) =>
                                            assignForm.setData('new_leader_password', e.target.value)
                                        }
                                    />
                                    <InputError message={assignForm.errors.new_leader_password} />
                                </div>
                            </div>
                        )}

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setAssignRayon(null)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={assignForm.processing}>
                                Tugaskan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal: Reset Leader Rayon Password */}
            <Dialog open={resetTarget !== null} onOpenChange={(open) => !open && setResetTarget(null)}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Reset Kata Sandi Leader Rayon</DialogTitle>
                        <DialogDescription>
                            Atur kata sandi baru untuk <strong>{resetTarget?.leader.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleResetPassword} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="ry-reset-pass">Kata sandi baru</Label>
                            <Input
                                id="ry-reset-pass"
                                type="password"
                                required
                                placeholder="Minimal 8 karakter"
                                value={resetForm.data.password}
                                onChange={(e) => resetForm.setData('password', e.target.value)}
                            />
                            <InputError message={resetForm.errors.password} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ry-reset-pass-confirm">Konfirmasi kata sandi</Label>
                            <Input
                                id="ry-reset-pass-confirm"
                                type="password"
                                required
                                placeholder="Ulangi kata sandi baru"
                                value={resetForm.data.password_confirmation}
                                onChange={(e) =>
                                    resetForm.setData('password_confirmation', e.target.value)
                                }
                            />
                            <InputError message={resetForm.errors.password_confirmation} />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={resetForm.processing}>
                                Reset Kata Sandi
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={revokeTarget !== null}
                onOpenChange={(open) => !open && setRevokeTarget(null)}
                title="Cabut Peran Leader Rayon FC?"
                description={`Cabut peran Leader Rayon FC dari ${revokeTarget?.leader.name ?? ''} pada ${revokeTarget?.rayon.name ?? ''}?`}
                confirmLabel="Ya, Cabut Peran"
                destructive
                processing={revoking}
                onConfirm={confirmRevokeLeader}
            />
        </section>
    );
}
