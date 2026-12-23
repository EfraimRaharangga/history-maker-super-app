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
        if (!window.confirm(`Cabut peran Leader Rayon FC dari ${leader.name} pada ${r.name}?`)) {
            return;
        }
        router.delete(
            route('wilayah.rayons.leaders.revoke', { rayon: r.id, leader: leader.id }),
            { preserveScroll: true },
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
        <section className="space-y-5 border-t border-stone-200/80 pt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="font-mono text-[11px] font-medium tracking-wider text-stone-400 uppercase">
                        Manajemen Rayon
                    </p>
                    <h2 className="font-heading text-lg font-semibold text-stone-900">
                        Buat &amp; Kelola Rayon FC di {wilayahName} ({rayons.length})
                    </h2>
                    <p className="text-xs text-stone-500">
                        Tambahkan Rayon FC baru dan promosikan Member FC atau buat akun Leader Rayon FC dengan tanggung jawab setara.
                    </p>
                </div>

                <Button
                    type="button"
                    onClick={() => {
                        createForm.clearErrors();
                        setCreateOpen(true);
                    }}
                    className="h-10 bg-stone-900 text-white hover:bg-stone-800"
                >
                    <Plus className="h-4 w-4" />
                    <span>Buat Rayon Baru</span>
                </Button>
            </div>

            <div className="divide-y divide-stone-200/70 border-t border-stone-200/70">
                {rayons.map((r) => {
                    const color = getFcColor(r.color_token);

                    return (
                        <div
                            key={r.id}
                            className="flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between"
                        >
                            <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dot}`} />
                                    <span className="font-heading text-sm font-semibold text-stone-900">
                                        {r.name}
                                    </span>
                                    <span className="font-mono text-[11px] text-stone-400">
                                        {r.code}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                r.is_active ? 'bg-emerald-500' : 'bg-stone-400'
                                            }`}
                                        />
                                        {r.is_active ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                                    {r.region && <span>{r.region}</span>}
                                    {r.regular_schedule && (
                                        <>
                                            <span aria-hidden="true">·</span>
                                            <span>{r.regular_schedule}</span>
                                        </>
                                    )}
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono text-stone-700">
                                        {r.members_count} Anggota · {r.participants_count} Tamu
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    {r.leaders.length === 0 ? (
                                        <span className="text-xs text-amber-700">
                                            Belum ada Leader Rayon terhubung
                                        </span>
                                    ) : (
                                        r.leaders.map((leader) => (
                                            <div
                                                key={leader.id}
                                                className="inline-flex items-center gap-1.5 rounded-md bg-stone-100/90 px-2.5 py-1 text-xs text-stone-700"
                                            >
                                                <span className="font-medium text-stone-900">
                                                    {leader.name}
                                                </span>
                                                <span className="font-mono text-[10px] text-stone-400">
                                                    ({leader.member_code})
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        resetForm.reset();
                                                        resetForm.clearErrors();
                                                        setResetTarget({ rayon: r, leader });
                                                    }}
                                                    title={`Reset kata sandi ${leader.name}`}
                                                    className="ml-1 rounded p-0.5 text-stone-400 hover:bg-stone-200/80 hover:text-stone-900"
                                                >
                                                    <KeyRound className="h-3 w-3" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRevokeLeader(r, leader)}
                                                    title={`Cabut peran Leader Rayon ${leader.name}`}
                                                    className="rounded p-0.5 text-stone-400 hover:bg-rose-100 hover:text-rose-700"
                                                >
                                                    <UserMinus className="h-3 w-3" />
                                                </button>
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
                                    className="h-9 bg-white text-xs"
                                >
                                    <UserPlus className="h-3.5 w-3.5" />
                                    <span>Hubungkan Leader Rayon</span>
                                </Button>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openEdit(r)}
                                    className="h-9 text-xs text-stone-600 hover:bg-stone-100"
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                    <span>Edit</span>
                                </Button>

                                <Link
                                    href={route('lead.dashboard', { fc_id: r.id })}
                                    className="inline-flex h-9 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                                >
                                    <span>Pantau</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" />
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
                                    className="flex h-9 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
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

                        <div className="space-y-3 rounded-lg bg-stone-100/80 p-4">
                            <p className="text-xs font-semibold text-stone-900">
                                Penugasan Leader Rayon FC
                            </p>
                            <div className="grid grid-cols-3 gap-1.5 text-xs">
                                {(['existing', 'new', 'none'] as const).map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        onClick={() => createForm.setData('leader_mode', mode)}
                                        className={`min-h-9 rounded-md px-2 font-medium ${
                                            createForm.data.leader_mode === mode
                                                ? 'bg-stone-900 text-white'
                                                : 'bg-white text-stone-600'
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
                                <select
                                    required
                                    value={createForm.data.existing_leader_id}
                                    onChange={(e) =>
                                        createForm.setData('existing_leader_id', e.target.value)
                                    }
                                    className="flex h-9 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
                                >
                                    <option value="">-- Pilih anggota wilayah ini --</option>
                                    {candidateLeaders.map((cand) => (
                                        <option key={cand.id} value={cand.id}>
                                            {cand.name} ({cand.member_code}) · {cand.roles_label}
                                        </option>
                                    ))}
                                </select>
                            )}

                            {createForm.data.leader_mode === 'new' && (
                                <div className="space-y-3">
                                    <Input
                                        required
                                        placeholder="Nama Lengkap Leader Rayon"
                                        value={createForm.data.new_leader_name}
                                        onChange={(e) =>
                                            createForm.setData('new_leader_name', e.target.value)
                                        }
                                        className="bg-white"
                                    />
                                    <div className="grid grid-cols-2 gap-3">
                                        <Input
                                            required
                                            placeholder="No. HP (0812...)"
                                            value={createForm.data.new_leader_phone}
                                            onChange={(e) =>
                                                createForm.setData('new_leader_phone', e.target.value)
                                            }
                                            className="bg-white"
                                        />
                                        <Input
                                            type="password"
                                            required
                                            placeholder="Kata sandi min. 8"
                                            value={createForm.data.new_leader_password}
                                            onChange={(e) =>
                                                createForm.setData('new_leader_password', e.target.value)
                                            }
                                            className="bg-white"
                                        />
                                    </div>
                                    <InputError message={createForm.errors.new_leader_phone} />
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
                        <div className="grid grid-cols-3 gap-3">
                            <Input
                                required
                                value={editForm.data.code}
                                onChange={(e) => editForm.setData('code', e.target.value)}
                            />
                            <Input
                                className="col-span-2"
                                required
                                value={editForm.data.name}
                                onChange={(e) => editForm.setData('name', e.target.value)}
                            />
                        </div>
                        <Input
                            placeholder="Jadwal rutin"
                            value={editForm.data.regular_schedule}
                            onChange={(e) => editForm.setData('regular_schedule', e.target.value)}
                        />
                        <select
                            value={editForm.data.color_token}
                            onChange={(e) =>
                                editForm.setData('color_token', e.target.value as FcColorToken)
                            }
                            className="flex h-9 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
                        >
                            {FC_COLOR_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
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
                                    className={`min-h-9 rounded-md font-medium ${
                                        assignForm.data.leader_mode === mode
                                            ? 'bg-stone-900 text-white'
                                            : 'bg-stone-100 text-stone-600'
                                    }`}
                                >
                                    {mode === 'existing' ? 'Pilih Member Eksisting' : 'Buat Akun Baru'}
                                </button>
                            ))}
                        </div>

                        {assignForm.data.leader_mode === 'existing' ? (
                            <select
                                required
                                value={assignForm.data.existing_leader_id}
                                onChange={(e) =>
                                    assignForm.setData('existing_leader_id', e.target.value)
                                }
                                className="flex h-9 w-full rounded-md border border-stone-200 bg-white px-3 text-sm"
                            >
                                <option value="">-- Pilih anggota --</option>
                                {candidateLeaders.map((cand) => (
                                    <option key={cand.id} value={cand.id}>
                                        {cand.name} ({cand.member_code}) · {cand.roles_label}
                                    </option>
                                ))}
                            </select>
                        ) : (
                            <div className="space-y-3">
                                <Input
                                    required
                                    placeholder="Nama Lengkap"
                                    value={assignForm.data.new_leader_name}
                                    onChange={(e) => assignForm.setData('new_leader_name', e.target.value)}
                                />
                                <Input
                                    required
                                    placeholder="No. HP (0812...)"
                                    value={assignForm.data.new_leader_phone}
                                    onChange={(e) => assignForm.setData('new_leader_phone', e.target.value)}
                                />
                                <Input
                                    type="password"
                                    required
                                    placeholder="Kata sandi min. 8"
                                    value={assignForm.data.new_leader_password}
                                    onChange={(e) =>
                                        assignForm.setData('new_leader_password', e.target.value)
                                    }
                                />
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
                        <Input
                            type="password"
                            required
                            placeholder="Kata sandi baru min. 8 karakter"
                            value={resetForm.data.password}
                            onChange={(e) => resetForm.setData('password', e.target.value)}
                        />
                        <InputError message={resetForm.errors.password} />
                        <Input
                            type="password"
                            required
                            placeholder="Konfirmasi kata sandi"
                            value={resetForm.data.password_confirmation}
                            onChange={(e) =>
                                resetForm.setData('password_confirmation', e.target.value)
                            }
                        />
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
        </section>
    );
}
