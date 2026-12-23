import { Head, router, useForm } from '@inertiajs/react';
import {
    KeyRound,
    Pencil,
    Search,
    Trash2,
    UserPlus,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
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
import type { MemberDirectoryItem } from '@/types';

interface WilayahOption {
    id: string;
    code: string;
    name: string;
}

interface RayonOption {
    id: string;
    wilayah_id: string;
    code: string;
    name: string;
}

interface MembersIndexProps {
    contextLabel: string;
    scopeLevel: 'head' | 'wilayah' | 'rayon';
    members: MemberDirectoryItem[];
    summary: {
        total: number;
        leader_wilayah: number;
        leader_rayon: number;
        members: number;
        participants: number;
        active: number;
    };
    manageableRoles: Array<{ value: string; label: string }>;
    wilayahOptions: WilayahOption[];
    rayonOptions: RayonOption[];
    filters: {
        wilayah_id: string;
        family_care_id: string;
        role: string;
        status: string;
        search: string;
    };
}

export default function MembersIndex({
    contextLabel,
    scopeLevel,
    members = [],
    summary,
    manageableRoles = [],
    wilayahOptions = [],
    rayonOptions = [],
    filters,
}: MembersIndexProps): React.ReactElement {
    const todayIso = React.useMemo(() => new Date().toISOString().slice(0, 10), []);

    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [formOpen, setFormOpen] = React.useState(false);
    const [editing, setEditing] = React.useState<MemberDirectoryItem | null>(null);
    const [resetTarget, setResetTarget] = React.useState<MemberDirectoryItem | null>(null);
    const [deleteTarget, setDeleteTarget] = React.useState<MemberDirectoryItem | null>(null);

    const form = useForm({
        name: '',
        role: 'participant',
        wilayah_id: '',
        family_care_id: '',
        member_code: '',
        phone: '',
        email: '',
        birth_date: '',
        joined_at: todayIso,
        password: '',
        has_served_as_rayon_leader: false,
        is_fu_team: false,
        is_active: true,
    });

    const resetForm = useForm({
        password: '',
        password_confirmation: '',
    });

    const isParticipantRole = form.data.role === 'participant';
    const isLeaderWilayahRole = form.data.role === 'leader_wilayah_fc';

    const availableRayonsForFilter = React.useMemo(() => {
        if (scopeLevel !== 'head') return rayonOptions;
        if (!filters?.wilayah_id || filters.wilayah_id === 'all') return rayonOptions;
        return rayonOptions.filter((r) => r.wilayah_id === filters.wilayah_id);
    }, [scopeLevel, rayonOptions, filters?.wilayah_id]);

    const availableRayonsForForm = React.useMemo(() => {
        if (scopeLevel !== 'head') return rayonOptions;
        if (!form.data.wilayah_id) return rayonOptions;
        return rayonOptions.filter((r) => r.wilayah_id === form.data.wilayah_id);
    }, [scopeLevel, rayonOptions, form.data.wilayah_id]);

    const openCreate = (): void => {
        setEditing(null);
        form.setData({
            name: '',
            role: 'participant',
            wilayah_id: wilayahOptions[0]?.id ?? '',
            family_care_id: '',
            member_code: '',
            phone: '',
            email: '',
            birth_date: '',
            joined_at: todayIso,
            password: '',
            has_served_as_rayon_leader: false,
            is_fu_team: false,
            is_active: true,
        });
        form.clearErrors();
        setFormOpen(true);
    };

    const openEdit = (item: MemberDirectoryItem): void => {
        setEditing(item);
        const defaultRole = manageableRoles.some((r) => r.value === item.primary_role)
            ? item.primary_role
            : (manageableRoles[0]?.value ?? 'participant');

        form.setData({
            name: item.name,
            role: defaultRole,
            wilayah_id: item.wilayah_id ?? '',
            family_care_id: item.family_care_id ?? '',
            member_code: item.member_code,
            phone: item.phone ?? '',
            email: item.email ?? '',
            birth_date: item.birth_date ?? '',
            joined_at: item.joined_at ?? todayIso,
            password: '',
            has_served_as_rayon_leader: item.has_served_as_rayon_leader,
            is_fu_team: item.is_fu_team,
            is_active: item.is_active,
        });
        form.clearErrors();
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (editing) {
            form.patch(route('members.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => {
                    setFormOpen(false);
                    setEditing(null);
                },
            });
            return;
        }
        form.post(route('members.store'), {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        });
    };

    const handleResetPassword = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (!resetTarget) return;
        resetForm.post(route('members.reset-password', resetTarget.id), {
            preserveScroll: true,
            onSuccess: () => {
                setResetTarget(null);
                resetForm.reset();
            },
        });
    };

    const handleDelete = (): void => {
        if (!deleteTarget) return;
        router.delete(route('members.destroy', deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        });
    };

    const applyFilters = (overrides: Partial<MembersIndexProps['filters']>): void => {
        const next = {
            wilayah_id: overrides.wilayah_id ?? filters?.wilayah_id ?? 'all',
            family_care_id: overrides.family_care_id ?? filters?.family_care_id ?? 'all',
            role: overrides.role ?? filters?.role ?? 'all',
            status: overrides.status ?? filters?.status ?? 'all',
            search: overrides.search !== undefined ? overrides.search : searchInput,
        };
        router.get(
            route('members.index'),
            {
                wilayah_id: next.wilayah_id === 'all' ? undefined : next.wilayah_id,
                family_care_id: next.family_care_id === 'all' ? undefined : next.family_care_id,
                role: next.role === 'all' ? undefined : next.role,
                status: next.status === 'all' ? undefined : next.status,
                search: next.search.trim() !== '' ? next.search.trim() : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const roleTabs = React.useMemo(() => {
        const base = [{ value: 'all', label: 'Semua', count: summary?.total ?? 0 }];
        if (scopeLevel === 'head') {
            base.push({
                value: 'leader_wilayah_fc',
                label: 'Leader Wilayah',
                count: summary?.leader_wilayah ?? 0,
            });
        }
        if (scopeLevel === 'head' || scopeLevel === 'wilayah') {
            base.push({
                value: 'leader_rayon_fc',
                label: 'Leader Rayon',
                count: summary?.leader_rayon ?? 0,
            });
        }
        base.push(
            { value: 'member_fc', label: 'Member FC', count: summary?.members ?? 0 },
            { value: 'participant', label: 'Participant', count: summary?.participants ?? 0 },
        );
        if (scopeLevel === 'head') {
            base.push({
                value: 'fu_team',
                label: 'FU Team',
                count: members.filter((m) => m.is_fu_team).length,
            });
        }
        return base;
    }, [scopeLevel, summary, members]);

    const descriptionText =
        scopeLevel === 'head'
            ? 'Kelola seluruh anggota lintas Wilayah dan Rayon, pindahkan penempatan, atur FU Team, angkat Leader Wilayah FC, serta reset kata sandi.'
            : scopeLevel === 'wilayah'
              ? 'Kelola seluruh anggota di Wilayah Anda, pindahkan antar Rayon, angkat atau cabut Leader Rayon FC, serta reset kata sandi.'
              : 'Kelola Member FC dan Participant di Rayon Anda, promosikan tamu baru, lengkapi tanggal lahir, serta reset kata sandi Member FC.';

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title="Direktori Anggota" />

            <div className="space-y-8">
                <PageHeader
                    eyebrow={contextLabel}
                    title="Direktori Anggota"
                    description={descriptionText}
                    actions={
                        <Button
                            type="button"
                            onClick={openCreate}
                            className="h-10 bg-stone-900 text-white hover:bg-stone-800"
                        >
                            <UserPlus className="h-4 w-4" />
                            <span>Tambah Anggota</span>
                        </Button>
                    }
                />

                {/* Unboxed KPI Strip */}
                <section className="grid grid-cols-2 gap-y-5 border-y border-stone-200/80 py-5 sm:grid-cols-3 sm:gap-y-4 lg:grid-cols-6 lg:divide-x lg:divide-stone-200/80 lg:gap-y-0">
                    <div className="lg:pr-4">
                        <div className="text-xs text-stone-500">Total Tercatat</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-stone-900">
                            {summary?.total ?? 0}
                        </div>
                    </div>
                    <div className="lg:px-4">
                        <div className="text-xs text-stone-500">Leader Wilayah</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-indigo-700">
                            {summary?.leader_wilayah ?? 0}
                        </div>
                    </div>
                    <div className="lg:px-4">
                        <div className="text-xs text-stone-500">Leader Rayon</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-indigo-700">
                            {summary?.leader_rayon ?? 0}
                        </div>
                    </div>
                    <div className="lg:px-4">
                        <div className="text-xs text-stone-500">Member FC</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-stone-900">
                            {summary?.members ?? 0}
                        </div>
                    </div>
                    <div className="lg:px-4">
                        <div className="text-xs text-stone-500">Participant</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-stone-900">
                            {summary?.participants ?? 0}
                        </div>
                    </div>
                    <div className="lg:pl-4">
                        <div className="text-xs text-stone-500">Aktif</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-emerald-700">
                            {summary?.active ?? 0}
                        </div>
                    </div>
                </section>

                {/* Role Tabs & Filters */}
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-stone-200/80 pb-3">
                        {roleTabs.map((tab) => {
                            const active = (filters?.role ?? 'all') === tab.value;
                            return (
                                <button
                                    key={tab.value}
                                    type="button"
                                    onClick={() => applyFilters({ role: tab.value })}
                                    className={`text-sm whitespace-nowrap transition-colors ${
                                        active
                                            ? 'font-medium text-stone-900 underline decoration-stone-900 decoration-2 underline-offset-[14px]'
                                            : 'text-stone-500 hover:text-stone-800'
                                    }`}
                                >
                                    {tab.label} ({tab.count})
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {scopeLevel === 'head' && (
                            <select
                                aria-label="Filter wilayah"
                                value={filters?.wilayah_id ?? 'all'}
                                onChange={(e) =>
                                    applyFilters({
                                        wilayah_id: e.target.value,
                                        family_care_id: 'all',
                                    })
                                }
                                className="h-9 rounded-md bg-stone-100/80 px-3 text-xs text-stone-800 focus:outline-none"
                            >
                                <option value="all">Semua Wilayah</option>
                                {wilayahOptions.map((w) => (
                                    <option key={w.id} value={w.id}>
                                        {w.code} — {w.name}
                                    </option>
                                ))}
                            </select>
                        )}

                        {(scopeLevel === 'head' || scopeLevel === 'wilayah') && (
                            <select
                                aria-label="Filter rayon"
                                value={filters?.family_care_id ?? 'all'}
                                onChange={(e) => applyFilters({ family_care_id: e.target.value })}
                                className="h-9 rounded-md bg-stone-100/80 px-3 text-xs text-stone-800 focus:outline-none"
                            >
                                <option value="all">Semua Rayon</option>
                                {availableRayonsForFilter.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.code} — {r.name}
                                    </option>
                                ))}
                            </select>
                        )}

                        <select
                            aria-label="Filter status"
                            value={filters?.status ?? 'all'}
                            onChange={(e) => applyFilters({ status: e.target.value })}
                            className="h-9 rounded-md bg-stone-100/80 px-3 text-xs text-stone-800 focus:outline-none"
                        >
                            <option value="all">Semua Status</option>
                            <option value="active">Aktif</option>
                            <option value="inactive">Nonaktif</option>
                            <option value="whitelisted">Punya Akses Login</option>
                        </select>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters({ search: searchInput });
                            }}
                            className="flex min-w-52 flex-1 items-center gap-1.5 sm:max-w-xs"
                        >
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                                <input
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Nama, HP, atau ID..."
                                    className="h-9 w-full rounded-md bg-stone-100/80 pr-3 pl-8 text-base text-stone-800 placeholder:text-stone-400 focus:bg-stone-100 focus:outline-none sm:text-sm"
                                />
                            </div>
                            <Button type="submit" variant="ghost" size="sm" className="h-9 text-stone-600">
                                Cari
                            </Button>
                        </form>
                    </div>
                </div>

                {/* Members Editorial Table */}
                {members.length === 0 ? (
                    <EmptyState
                        title="Belum ada anggota sesuai filter"
                        description="Ubah kata kunci pencarian atau tambahkan anggota baru."
                        action={
                            <Button type="button" size="sm" onClick={openCreate}>
                                <UserPlus className="h-4 w-4" />
                                <span>Tambah Anggota</span>
                            </Button>
                        }
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-stone-200 text-xs font-medium text-stone-400">
                                    <th className="py-3 pr-4 font-medium">Nama &amp; ID</th>
                                    {(scopeLevel === 'head' || scopeLevel === 'wilayah') && (
                                        <th className="px-3 py-3 font-medium">Wilayah / Rayon</th>
                                    )}
                                    <th className="px-3 py-3 font-medium">Peran</th>
                                    <th className="px-3 py-3 font-medium">No. HP / WA</th>
                                    <th className="px-3 py-3 font-medium">Tgl Lahir</th>
                                    <th className="px-3 py-3 font-medium">Status</th>
                                    <th className="py-3 pl-3 text-right font-medium">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-200/70">
                                {members.map((m) => (
                                    <tr key={m.id} className="transition-colors hover:bg-stone-100/50">
                                        <td className="py-3.5 pr-4">
                                            <div className="font-medium text-stone-900">{m.name}</div>
                                            <div className="font-mono text-[11px] text-stone-400">
                                                {m.member_code}
                                            </div>
                                        </td>
                                        {(scopeLevel === 'head' || scopeLevel === 'wilayah') && (
                                            <td className="px-3 py-3.5 text-xs text-stone-600">
                                                <div className="font-medium text-stone-800">
                                                    {m.family_care_name ?? '-'}
                                                </div>
                                                {scopeLevel === 'head' && (
                                                    <div className="text-[11px] text-stone-400">
                                                        {m.wilayah_name ?? 'Pusat / Belum ditempatkan'}
                                                    </div>
                                                )}
                                            </td>
                                        )}
                                        <td className="px-3 py-3.5 text-xs text-stone-600">
                                            <span
                                                className={
                                                    m.is_leadership
                                                        ? 'font-semibold text-indigo-700'
                                                        : 'text-stone-700'
                                                }
                                            >
                                                {m.roles.map((r) => r.label).join(' · ')}
                                            </span>
                                            {m.has_served_as_rayon_leader &&
                                                m.primary_role !== 'leader_rayon_fc' &&
                                                m.primary_role !== 'leader_wilayah_fc' &&
                                                m.primary_role !== 'head_depart_fc' && (
                                                    <div className="mt-0.5 text-[10px] text-stone-400">
                                                        Pernah menjabat Leader Rayon
                                                    </div>
                                                )}
                                        </td>
                                        <td className="px-3 py-3.5 font-mono text-xs text-stone-500">
                                            {m.phone ?? '-'}
                                        </td>
                                        <td className="px-3 py-3.5 text-xs text-stone-500">
                                            {m.birth_date_formatted ?? '-'}
                                        </td>
                                        <td className="px-3 py-3.5">
                                            <span className="inline-flex items-center gap-1.5 text-xs text-stone-600">
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${
                                                        m.is_active ? 'bg-emerald-500' : 'bg-rose-500'
                                                    }`}
                                                />
                                                <span>
                                                    {m.is_active ? 'Aktif' : 'Nonaktif'}
                                                    {m.is_whitelisted ? ' · Login' : ''}
                                                </span>
                                            </span>
                                        </td>
                                        <td className="py-3.5 pl-3 text-right">
                                            {m.can_edit ? (
                                                <div className="inline-flex items-center gap-1">
                                                    {m.can_reset_password && (
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                resetForm.reset();
                                                                resetForm.clearErrors();
                                                                setResetTarget(m);
                                                            }}
                                                            title={`Reset kata sandi ${m.name}`}
                                                            className="h-8 w-8 p-0 text-stone-400 hover:bg-stone-200/60 hover:text-stone-900"
                                                        >
                                                            <KeyRound className="h-3.5 w-3.5" />
                                                        </Button>
                                                    )}
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => openEdit(m)}
                                                        title={`Edit ${m.name}`}
                                                        className="h-8 w-8 p-0 text-stone-500 hover:bg-stone-200/60 hover:text-stone-900"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setDeleteTarget(m)}
                                                        title={`Hapus / nonaktifkan ${m.name}`}
                                                        className="h-8 w-8 p-0 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <span className="text-[11px] text-stone-400">
                                                    Hanya lihat
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create / Edit Modal */}
            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? `Edit: ${editing.name}` : 'Tambah Anggota / Participant'}
                        </DialogTitle>
                        <DialogDescription>
                            Anggota resmi mendapat akses login (No. HP / ID Anggota + Kata Sandi). Participant dicatat tanpa akses login.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="m-name">Nama Lengkap</Label>
                            <Input
                                id="m-name"
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                className="text-base sm:text-sm"
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="m-role">Peran di FC</Label>
                                <select
                                    id="m-role"
                                    value={form.data.role}
                                    onChange={(e) => form.setData('role', e.target.value)}
                                    className="flex h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-base sm:h-9 sm:text-sm"
                                >
                                    {manageableRoles.map((r) => (
                                        <option key={r.value} value={r.value}>
                                            {r.label}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={form.errors.role} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="m-code">ID Anggota (Opsional / Auto)</Label>
                                <Input
                                    id="m-code"
                                    value={form.data.member_code}
                                    onChange={(e) => form.setData('member_code', e.target.value)}
                                    placeholder="Auto: HM-2026-..."
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.member_code} />
                            </div>
                        </div>

                        {scopeLevel === 'head' && (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="m-wilayah">Wilayah FC</Label>
                                    <select
                                        id="m-wilayah"
                                        value={form.data.wilayah_id}
                                        onChange={(e) =>
                                            form.setData((prev) => ({
                                                ...prev,
                                                wilayah_id: e.target.value,
                                                family_care_id: '',
                                            }))
                                        }
                                        className="flex h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-base sm:h-9 sm:text-sm"
                                    >
                                        <option value="">-- Tanpa Wilayah --</option>
                                        {wilayahOptions.map((w) => (
                                            <option key={w.id} value={w.id}>
                                                {w.code} — {w.name}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={form.errors.wilayah_id} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="m-rayon">Rayon FC</Label>
                                    <select
                                        id="m-rayon"
                                        value={form.data.family_care_id}
                                        onChange={(e) => form.setData('family_care_id', e.target.value)}
                                        className="flex h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-base sm:h-9 sm:text-sm"
                                    >
                                        <option value="">-- Tanpa Rayon --</option>
                                        {availableRayonsForForm.map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.code} — {r.name}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={form.errors.family_care_id} />
                                </div>
                            </div>
                        )}

                        {scopeLevel === 'wilayah' && (
                            <div className="space-y-1.5">
                                <Label htmlFor="m-rayon-w">Rayon FC (dalam Wilayah Anda)</Label>
                                <select
                                    id="m-rayon-w"
                                    value={form.data.family_care_id}
                                    onChange={(e) => form.setData('family_care_id', e.target.value)}
                                    className="flex h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-base sm:h-9 sm:text-sm"
                                >
                                    <option value="">-- Tanpa Rayon --</option>
                                    {rayonOptions.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.code} — {r.name}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={form.errors.family_care_id} />
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="m-phone">
                                    No. HP / WA {!isParticipantRole ? '(Wajib)' : '(Opsional)'}
                                </Label>
                                <Input
                                    id="m-phone"
                                    required={!isParticipantRole}
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                    placeholder="0812..."
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.phone} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="m-dob">Tanggal Lahir</Label>
                                <Input
                                    id="m-dob"
                                    type="date"
                                    value={form.data.birth_date}
                                    onChange={(e) => form.setData('birth_date', e.target.value)}
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.birth_date} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="m-joined">Tanggal Bergabung</Label>
                                <Input
                                    id="m-joined"
                                    type="date"
                                    value={form.data.joined_at}
                                    onChange={(e) => form.setData('joined_at', e.target.value)}
                                    className="text-base sm:text-sm"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="m-email">Email (Opsional)</Label>
                                <Input
                                    id="m-email"
                                    type="email"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    className="text-base sm:text-sm"
                                />
                                <InputError message={form.errors.email} />
                            </div>
                        </div>

                        {!isParticipantRole && (
                            <div className="space-y-1.5 rounded-lg bg-stone-100/80 p-3.5">
                                <Label htmlFor="m-pass">
                                    {editing && editing.has_password
                                        ? 'Kata Sandi Baru (Kosongkan jika tidak diubah)'
                                        : 'Kata Sandi Login (Min. 8 karakter)'}
                                </Label>
                                <Input
                                    id="m-pass"
                                    type="password"
                                    required={!editing || !editing.has_password}
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    className="bg-white text-base sm:text-sm"
                                />
                                <InputError message={form.errors.password} />
                            </div>
                        )}

                        {isLeaderWilayahRole && (
                            <p className="rounded-md bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900">
                                Syarat promosi: hanya anggota yang pernah atau sedang menjabat sebagai Leader Rayon FC yang dapat diangkat menjadi Leader Wilayah FC.
                            </p>
                        )}

                        <div className="space-y-2.5 pt-1">
                            {scopeLevel === 'head' && (
                                <>
                                    <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                                        <Checkbox
                                            checked={form.data.has_served_as_rayon_leader}
                                            onCheckedChange={(checked) =>
                                                form.setData('has_served_as_rayon_leader', Boolean(checked))
                                            }
                                        />
                                        <span>
                                            Pernah menjabat sebagai Leader Rayon FC (syarat bootstrap Leader Wilayah)
                                        </span>
                                    </label>
                                    <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                                        <Checkbox
                                            checked={form.data.is_fu_team}
                                            onCheckedChange={(checked) =>
                                                form.setData('is_fu_team', Boolean(checked))
                                            }
                                        />
                                        <span>Juga anggota FU Team (Follow-Up Thrive)</span>
                                    </label>
                                </>
                            )}

                            <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
                                <Checkbox
                                    checked={form.data.is_active}
                                    onCheckedChange={(checked) => form.setData('is_active', Boolean(checked))}
                                />
                                <span>Status Anggota Aktif (muncul di absensi &amp; kalender)</span>
                            </label>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {editing ? 'Simpan Perubahan' : 'Tambahkan'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Reset Password Modal */}
            <Dialog open={resetTarget !== null} onOpenChange={(open) => !open && setResetTarget(null)}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Reset Kata Sandi</DialogTitle>
                        <DialogDescription>
                            Buat kata sandi baru untuk <strong>{resetTarget?.name}</strong> (
                            {resetTarget?.member_code}).
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleResetPassword} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="rm-pass">Kata Sandi Baru</Label>
                            <Input
                                id="rm-pass"
                                type="password"
                                required
                                value={resetForm.data.password}
                                onChange={(e) => resetForm.setData('password', e.target.value)}
                                placeholder="Minimal 8 karakter"
                                className="text-base sm:text-sm"
                            />
                            <InputError message={resetForm.errors.password} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="rm-pass-confirm">Konfirmasi Kata Sandi</Label>
                            <Input
                                id="rm-pass-confirm"
                                type="password"
                                required
                                value={resetForm.data.password_confirmation}
                                onChange={(e) =>
                                    resetForm.setData('password_confirmation', e.target.value)
                                }
                                className="text-base sm:text-sm"
                            />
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

            {/* Delete / Deactivate Confirmation */}
            <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus atau Nonaktifkan Anggota?</DialogTitle>
                        <DialogDescription>
                            Jika <strong>{deleteTarget?.name}</strong> sudah memiliki catatan kehadiran sebelumnya, akun akan otomatis dinonaktifkan agar histori kehadiran tetap akurat.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
                            Batal
                        </Button>
                        <Button type="button" variant="destructive" onClick={handleDelete}>
                            Ya, Lanjutkan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AuthenticatedLayout>
    );
}
