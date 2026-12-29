import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AtSign,
    ExternalLink,
    KeyRound,
    Link2,
    MapPin,
    MessageCircle,
    Pencil,
    Search,
    Trash2,
    UserPlus,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { AccountLinkShareModal } from '@/components/shared/AccountLinkShareModal';
import { AreaCombobox } from '@/components/shared/AreaCombobox';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import {
    ActiveFilterChips,
    type FilterChip,
    FilterSheetModal,
    FilterTriggerButton,
} from '@/components/shared/FilterSheetModal';
import { PageHeader } from '@/components/shared/PageHeader';
import { PaginationBar } from '@/components/shared/PaginationBar';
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
import {
    DISTRICT_NAMES,
    getSubDistrictSuggestions,
    isKnownDistrict,
} from '@/data/semarang-areas';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type {
    ActivationInvitePayload,
    MemberDirectoryItem,
    PaginationMeta,
    SharedData,
} from '@/types';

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
    actorWilayahName?: string | null;
    actorRayonName?: string | null;
    scopeLevel: 'head' | 'wilayah' | 'rayon';
    members: MemberDirectoryItem[];
    pagination?: PaginationMeta;
    summary: {
        total: number;
        leader_wilayah: number;
        leader_rayon: number;
        members: number;
        participants: number;
        fu_team: number;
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
    actorWilayahName,
    actorRayonName,
    scopeLevel,
    members = [],
    pagination,
    summary,
    manageableRoles = [],
    wilayahOptions = [],
    rayonOptions = [],
    filters,
}: MembersIndexProps): React.ReactElement {
    const todayIso = React.useMemo(() => new Date().toISOString().slice(0, 10), []);
    const { flash } = usePage<SharedData>().props;

    const defaultCreateRole = React.useMemo(() => {
        if (manageableRoles.some((r) => r.value === 'member_fc')) {
            return 'member_fc';
        }
        return manageableRoles[0]?.value ?? 'participant';
    }, [manageableRoles]);

    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [filterOpen, setFilterOpen] = React.useState(false);
    const [draftWilayah, setDraftWilayah] = React.useState(filters?.wilayah_id ?? 'all');
    const [draftRayon, setDraftRayon] = React.useState(filters?.family_care_id ?? 'all');
    const [draftStatus, setDraftStatus] = React.useState(filters?.status ?? 'all');
    const [formOpen, setFormOpen] = React.useState(false);
    const [editing, setEditing] = React.useState<MemberDirectoryItem | null>(null);
    const [detailTarget, setDetailTarget] = React.useState<MemberDirectoryItem | null>(null);
    const [resetTarget, setResetTarget] = React.useState<MemberDirectoryItem | null>(null);
    const [deleteTarget, setDeleteTarget] = React.useState<MemberDirectoryItem | null>(null);
    const [inviteModal, setInviteModal] = React.useState<ActivationInvitePayload | null>(null);
    const [regeneratingId, setRegeneratingId] = React.useState<string | null>(null);
    const [creatingResetLink, setCreatingResetLink] = React.useState(false);

    React.useEffect(() => {
        if (flash?.activationInvite) {
            setInviteModal(flash.activationInvite);
        }
    }, [flash?.activationInvite]);

    const form = useForm({
        name: '',
        role: defaultCreateRole,
        wilayah_id: '',
        family_care_id: '',
        member_code: '',
        phone: '',
        email: '',
        instagram_handle: '',
        district: '',
        sub_district: '',
        address: '',
        birth_date: '',
        joined_at: todayIso,
        has_served_as_rayon_leader: false,
        also_leader_rayon_fc: false,
        is_active: true,
    });

    const subDistrictSuggestions = React.useMemo(
        () => getSubDistrictSuggestions(form.data.district),
        [form.data.district],
    );

    const isParticipantRole = form.data.role === 'participant';
    const isLeaderWilayahRole = form.data.role === 'leader_wilayah_fc';

    const availableRayonsForFilter = React.useMemo(() => {
        if (scopeLevel !== 'head') return rayonOptions;
        if (!filters?.wilayah_id || filters.wilayah_id === 'all') return rayonOptions;
        return rayonOptions.filter((r) => r.wilayah_id === filters.wilayah_id);
    }, [scopeLevel, rayonOptions, filters?.wilayah_id]);

    const availableRayonsForDraft = React.useMemo(() => {
        if (scopeLevel !== 'head') return rayonOptions;
        if (!draftWilayah || draftWilayah === 'all') return rayonOptions;
        return rayonOptions.filter((r) => r.wilayah_id === draftWilayah);
    }, [scopeLevel, rayonOptions, draftWilayah]);

    const openFilterSheet = (): void => {
        setDraftWilayah(filters?.wilayah_id ?? 'all');
        setDraftRayon(filters?.family_care_id ?? 'all');
        setDraftStatus(filters?.status ?? 'all');
        setFilterOpen(true);
    };

    const statusLabels: Record<string, string> = {
        active: 'Aktif',
        pending_activation: 'Menunggu aktivasi',
        inactive: 'Nonaktif',
        whitelisted: 'Punya Akses Login',
    };

    const filterChips = React.useMemo<FilterChip[]>(() => {
        const chips: FilterChip[] = [];
        if (scopeLevel === 'head' && filters?.wilayah_id && filters.wilayah_id !== 'all') {
            const w = wilayahOptions.find((item) => item.id === filters.wilayah_id);
            chips.push({
                key: 'wilayah_id',
                label: w ? `${w.code} · ${w.name}` : 'Wilayah terpilih',
                onRemove: () => applyFilters({ wilayah_id: 'all', family_care_id: 'all' }),
            });
        }
        if (
            (scopeLevel === 'head' || scopeLevel === 'wilayah') &&
            filters?.family_care_id &&
            filters.family_care_id !== 'all'
        ) {
            const r = rayonOptions.find((item) => item.id === filters.family_care_id);
            chips.push({
                key: 'family_care_id',
                label: r ? `${r.code} · ${r.name}` : 'Rayon terpilih',
                onRemove: () => applyFilters({ family_care_id: 'all' }),
            });
        }
        if (filters?.status && filters.status !== 'all') {
            chips.push({
                key: 'status',
                label: statusLabels[filters.status] ?? filters.status,
                onRemove: () => applyFilters({ status: 'all' }),
            });
        }
        return chips;
    }, [scopeLevel, filters, wilayahOptions, rayonOptions]);

    const resetMemberFilters = (): void => {
        setSearchInput('');
        setFilterOpen(false);
        applyFilters({
            wilayah_id: 'all',
            family_care_id: 'all',
            status: 'all',
            search: '',
        });
    };

    const availableRayonsForForm = React.useMemo(() => {
        if (scopeLevel !== 'head') return rayonOptions;
        if (!form.data.wilayah_id) return rayonOptions;
        return rayonOptions.filter((r) => r.wilayah_id === form.data.wilayah_id);
    }, [scopeLevel, rayonOptions, form.data.wilayah_id]);

    const openCreate = (): void => {
        setEditing(null);
        form.setData({
            name: '',
            role: defaultCreateRole,
            wilayah_id: wilayahOptions[0]?.id ?? '',
            family_care_id: '',
            member_code: '',
            phone: '',
            email: '',
            instagram_handle: '',
            district: '',
            sub_district: '',
            address: '',
            birth_date: '',
            joined_at: todayIso,
            has_served_as_rayon_leader: false,
            also_leader_rayon_fc: false,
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
            instagram_handle: item.instagram_handle ?? '',
            district: item.district ?? '',
            sub_district: item.sub_district ?? '',
            address: item.address ?? '',
            birth_date: item.birth_date ?? '',
            joined_at: item.joined_at ?? todayIso,
            has_served_as_rayon_leader: item.has_served_as_rayon_leader,
            also_leader_rayon_fc: Boolean(item.is_leader_rayon_fc),
            is_active: item.is_active,
        });
        form.clearErrors();
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (editing) {
            form.transform((data) => {
                const payload: Record<string, unknown> = {
                    name: data.name,
                    role: data.role,
                    wilayah_id: data.wilayah_id,
                    family_care_id: data.family_care_id,
                    member_code: data.member_code,
                    phone: data.phone,
                    email: data.email,
                    instagram_handle: data.instagram_handle,
                    district: data.district,
                    sub_district: data.sub_district,
                    address: data.address,
                    birth_date: data.birth_date,
                    joined_at: data.joined_at,
                    is_active: data.is_active,
                };
                if (data.role === 'leader_wilayah_fc') {
                    payload.also_leader_rayon_fc = data.also_leader_rayon_fc;
                    if (scopeLevel === 'head') {
                        payload.has_served_as_rayon_leader = data.has_served_as_rayon_leader;
                    }
                }
                return payload;
            });
            form.patch(route('members.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => {
                    setFormOpen(false);
                    setEditing(null);
                },
            });
            return;
        }

        form.transform((data) => {
            const payload: Record<string, unknown> = {
                name: data.name,
                role: data.role,
                phone: data.phone,
            };
            if (scopeLevel === 'head') {
                payload.wilayah_id = data.wilayah_id;
                payload.family_care_id = data.family_care_id;
            } else if (scopeLevel === 'wilayah') {
                payload.family_care_id = data.family_care_id;
            }
            if (scopeLevel === 'head' && data.role === 'leader_wilayah_fc') {
                payload.has_served_as_rayon_leader = data.has_served_as_rayon_leader;
                payload.also_leader_rayon_fc = data.also_leader_rayon_fc;
            }
            return payload;
        });
        form.post(route('members.store'), {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        });
    };

    const handleRegenerateInvite = (member: MemberDirectoryItem): void => {
        setRegeneratingId(member.id);
        router.post(
            route('members.activation-link', member.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setRegeneratingId(null),
            },
        );
    };

    const confirmCreateResetLink = (): void => {
        if (!resetTarget) return;
        setCreatingResetLink(true);
        router.post(
            route('members.reset-password', resetTarget.id),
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
                count: summary?.fu_team ?? 0,
            });
        }
        return base;
    }, [scopeLevel, summary]);

    const descriptionText =
        scopeLevel === 'head'
            ? 'Kelola anggota lintas Wilayah dan Rayon, FU Team, dan reset kata sandi'
            : scopeLevel === 'wilayah'
              ? 'Kelola anggota Wilayah, pindahkan Rayon, dan atur Leader Rayon FC'
              : 'Kelola Member FC dan Participant di Rayon Anda';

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
                            className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:h-10 sm:w-auto"
                        >
                            <UserPlus className="h-4 w-4" />
                            <span>Tambah Anggota</span>
                        </Button>
                    }
                />

                {/* Unboxed KPI Strip */}
                <section className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-border/80 py-5 sm:grid-cols-3 sm:gap-y-4 lg:grid-cols-6 lg:gap-x-0 lg:gap-y-0 lg:divide-x lg:divide-border/80">
                    <div className="lg:pr-4">
                        <div className="text-xs text-muted-foreground">Total Tercatat</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-ink">
                            {summary?.total ?? 0}
                        </div>
                    </div>
                    <div className="lg:px-4">
                        <div className="text-xs text-muted-foreground">Leader Wilayah</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-primary">
                            {summary?.leader_wilayah ?? 0}
                        </div>
                    </div>
                    <div className="lg:px-4">
                        <div className="text-xs text-muted-foreground">Leader Rayon</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-primary">
                            {summary?.leader_rayon ?? 0}
                        </div>
                    </div>
                    <div className="lg:px-4">
                        <div className="text-xs text-muted-foreground">Member FC</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-ink">
                            {summary?.members ?? 0}
                        </div>
                    </div>
                    <div className="lg:px-4">
                        <div className="text-xs text-muted-foreground">Participant</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-ink">
                            {summary?.participants ?? 0}
                        </div>
                    </div>
                    <div className="lg:pl-4">
                        <div className="text-xs text-muted-foreground">Aktif</div>
                        <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                            {summary?.active ?? 0}
                        </div>
                    </div>
                </section>

                {/* Role Border-Bottom Tabs & Filters */}
                <div className="space-y-4">
                    <div className="no-scrollbar flex items-center gap-6 overflow-x-auto border-b border-border/80">
                        {roleTabs.map((tab) => {
                            const active = (filters?.role ?? 'all') === tab.value;
                            return (
                                <button
                                    key={tab.value}
                                    type="button"
                                    onClick={() => applyFilters({ role: tab.value })}
                                    className={`-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-0.5 text-sm whitespace-nowrap tabular-nums transition-colors duration-150 ${
                                        active
                                            ? 'border-primary font-medium text-primary'
                                            : 'border-transparent text-muted-foreground hover:text-ink'
                                    }`}
                                >
                                    {tab.label} ({tab.count})
                                </button>
                            );
                        })}
                    </div>

                    <div className="space-y-2.5">
                        <div className="flex items-center gap-2">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyFilters({ search: searchInput });
                                }}
                                className="flex min-w-0 flex-1 items-center gap-2"
                            >
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        value={searchInput}
                                        onChange={(e) => setSearchInput(e.target.value)}
                                        placeholder="Cari nama, HP, atau ID"
                                        className="h-11 w-full rounded-lg bg-secondary pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                    />
                                </div>
                            </form>

                            <FilterTriggerButton
                                activeCount={filterChips.length}
                                onClick={openFilterSheet}
                                ariaLabel="Buka filter anggota"
                            />
                        </div>

                        <ActiveFilterChips chips={filterChips} onResetAll={resetMemberFilters} />
                    </div>

                    <FilterSheetModal
                        open={filterOpen}
                        onOpenChange={setFilterOpen}
                        title="Filter Anggota"
                        description="Saring direktori anggota berdasarkan cakupan atau status akun."
                        onReset={resetMemberFilters}
                        onApply={() => {
                            setFilterOpen(false);
                            applyFilters({
                                wilayah_id: scopeLevel === 'head' ? draftWilayah : undefined,
                                family_care_id:
                                    scopeLevel === 'head' || scopeLevel === 'wilayah'
                                        ? draftRayon
                                        : undefined,
                                status: draftStatus,
                            });
                        }}
                    >
                        {scopeLevel === 'head' && (
                            <div className="space-y-1.5">
                                <Label htmlFor="m-filter-wilayah">Wilayah FC</Label>
                                <select
                                    id="m-filter-wilayah"
                                    value={draftWilayah}
                                    onChange={(e) => {
                                        setDraftWilayah(e.target.value);
                                        setDraftRayon('all');
                                    }}
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                >
                                    <option value="all">Semua Wilayah</option>
                                    {wilayahOptions.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.code} — {w.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {(scopeLevel === 'head' || scopeLevel === 'wilayah') && (
                            <div className="space-y-1.5">
                                <Label htmlFor="m-filter-rayon">Rayon FC</Label>
                                <select
                                    id="m-filter-rayon"
                                    value={draftRayon}
                                    onChange={(e) => setDraftRayon(e.target.value)}
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                >
                                    <option value="all">Semua Rayon</option>
                                    {availableRayonsForDraft.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.code} — {r.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="m-filter-status">Status Akun</Label>
                            <select
                                id="m-filter-status"
                                value={draftStatus}
                                onChange={(e) => setDraftStatus(e.target.value)}
                                className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                            >
                                <option value="all">Semua Status</option>
                                <option value="active">Aktif</option>
                                <option value="pending_activation">Menunggu aktivasi</option>
                                <option value="inactive">Nonaktif</option>
                                <option value="whitelisted">Punya Akses Login</option>
                            </select>
                        </div>
                    </FilterSheetModal>
                </div>

                {/* Members Responsive List (Mobile) + Editorial Table (Desktop) */}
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
                    <>
                        {/* Mobile Card List (< md) */}
                        <div className="divide-y divide-border/70 border-t border-border/70 md:hidden">
                            {members.map((m) => (
                                <article key={m.id} className="space-y-3 py-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <button
                                                type="button"
                                                onClick={() => setDetailTarget(m)}
                                                className="block max-w-full truncate rounded-sm text-left text-sm font-semibold text-ink underline-offset-2 hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                            >
                                                {m.name}
                                            </button>
                                            <p className="font-mono text-xs tabular-nums text-muted-foreground">
                                                {m.member_code}
                                            </p>
                                        </div>
                                        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                                            <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                    !m.is_active
                                                        ? 'bg-rose-500'
                                                        : m.is_pending_activation
                                                          ? 'bg-amber-500'
                                                          : 'bg-emerald-500'
                                                }`}
                                            />
                                            <span>
                                                {!m.is_active
                                                    ? 'Nonaktif'
                                                    : m.is_pending_activation
                                                      ? 'Menunggu aktivasi'
                                                      : 'Aktif'}
                                            </span>
                                        </span>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                        <p
                                            className={
                                                m.is_leadership
                                                    ? 'font-semibold text-primary'
                                                    : 'text-foreground'
                                            }
                                        >
                                            {m.roles.map((r) => r.label).join(' · ')}
                                            {m.is_whitelisted ? ' · Login' : ''}
                                        </p>
                                        {m.has_served_as_rayon_leader &&
                                            m.primary_role !== 'leader_rayon_fc' &&
                                            m.primary_role !== 'leader_wilayah_fc' &&
                                            m.primary_role !== 'head_depart_fc' && (
                                                <p className="text-xs text-muted-foreground">
                                                    Pernah menjabat Leader Rayon
                                                </p>
                                            )}
                                        {(scopeLevel === 'head' || scopeLevel === 'wilayah') && (
                                            <p className="text-muted-foreground">
                                                {m.family_care_name ?? '-'}
                                                {scopeLevel === 'head'
                                                    ? ` · ${m.wilayah_name ?? 'Pusat / Belum ditempatkan'}`
                                                    : ''}
                                            </p>
                                        )}
                                        <div className="flex flex-wrap gap-x-4 gap-y-0.5 pt-0.5 text-muted-foreground">
                                            <span className="font-mono tabular-nums">
                                                {m.phone ?? 'Tanpa HP'}
                                            </span>
                                            {m.birth_date_formatted && (
                                                <span className="tabular-nums">
                                                    Lahir: {m.birth_date_formatted}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {m.can_edit ? (
                                        <div className="flex flex-wrap items-center gap-2 pt-1">
                                            {m.can_regenerate_activation ? (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={regeneratingId === m.id}
                                                    onClick={() => handleRegenerateInvite(m)}
                                                    className="min-h-11 rounded-lg bg-card text-xs"
                                                >
                                                    <Link2 className="h-4 w-4" />
                                                    <span>
                                                        {regeneratingId === m.id
                                                            ? 'Membuat...'
                                                            : 'Buat Ulang Link Aktivasi'}
                                                    </span>
                                                </Button>
                                            ) : (
                                                m.can_reset_password && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setResetTarget(m)}
                                                        className="min-h-11 rounded-lg bg-card text-xs"
                                                    >
                                                        <KeyRound className="h-4 w-4" />
                                                        <span>Reset Sandi</span>
                                                    </Button>
                                                )
                                            )}
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => openEdit(m)}
                                                className="min-h-11 rounded-lg bg-card text-xs"
                                            >
                                                <Pencil className="h-4 w-4" />
                                                <span>Edit</span>
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setDeleteTarget(m)}
                                                className="min-h-11 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                <span>Hapus</span>
                                            </Button>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">Hanya lihat</p>
                                    )}
                                </article>
                            ))}
                        </div>

                        {/* Desktop Editorial Table (>= md) */}
                        <div className="hidden overflow-x-auto md:block">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border text-xs font-medium text-muted-foreground">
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
                                <tbody className="divide-y divide-border/70">
                                    {members.map((m) => (
                                        <tr key={m.id} className="transition-colors duration-150 hover:bg-secondary/60">
                                            <td className="py-3.5 pr-4">
                                                <button
                                                    type="button"
                                                    onClick={() => setDetailTarget(m)}
                                                    className="block rounded-sm text-left font-medium text-ink underline-offset-2 hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                                >
                                                    {m.name}
                                                </button>
                                                <div className="font-mono text-xs tabular-nums text-muted-foreground">
                                                    {m.member_code}
                                                </div>
                                            </td>
                                            {(scopeLevel === 'head' || scopeLevel === 'wilayah') && (
                                                <td className="px-3 py-3.5 text-xs text-muted-foreground">
                                                    <div className="font-medium text-foreground">
                                                        {m.family_care_name ?? '-'}
                                                    </div>
                                                    {scopeLevel === 'head' && (
                                                        <div className="text-xs text-muted-foreground">
                                                            {m.wilayah_name ?? 'Pusat / Belum ditempatkan'}
                                                        </div>
                                                    )}
                                                </td>
                                            )}
                                            <td className="px-3 py-3.5 text-xs text-muted-foreground">
                                                <span
                                                    className={
                                                        m.is_leadership
                                                            ? 'font-semibold text-primary'
                                                            : 'text-foreground'
                                                    }
                                                >
                                                    {m.roles.map((r) => r.label).join(' · ')}
                                                </span>
                                                {m.has_served_as_rayon_leader &&
                                                    m.primary_role !== 'leader_rayon_fc' &&
                                                    m.primary_role !== 'leader_wilayah_fc' &&
                                                    m.primary_role !== 'head_depart_fc' && (
                                                        <div className="mt-0.5 text-xs text-muted-foreground">
                                                            Pernah menjabat Leader Rayon
                                                        </div>
                                                    )}
                                            </td>
                                            <td className="px-3 py-3.5 font-mono text-xs tabular-nums text-muted-foreground">
                                                {m.phone ?? '-'}
                                            </td>
                                            <td className="px-3 py-3.5 text-xs tabular-nums text-muted-foreground">
                                                {m.birth_date_formatted ?? '-'}
                                            </td>
                                            <td className="px-3 py-3.5">
                                                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <span
                                                        className={`h-1.5 w-1.5 rounded-full ${
                                                            !m.is_active
                                                                ? 'bg-rose-500'
                                                                : m.is_pending_activation
                                                                  ? 'bg-amber-500'
                                                                  : 'bg-emerald-500'
                                                        }`}
                                                    />
                                                    <span>
                                                        {!m.is_active
                                                            ? 'Nonaktif'
                                                            : m.is_pending_activation
                                                              ? 'Menunggu aktivasi'
                                                              : `Aktif${m.is_whitelisted ? ' · Login' : ''}`}
                                                    </span>
                                                </span>
                                            </td>
                                            <td className="py-3.5 pl-3 text-right">
                                                {m.can_edit ? (
                                                    <div className="inline-flex items-center gap-1">
                                                        {m.can_regenerate_activation ? (
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                disabled={regeneratingId === m.id}
                                                                onClick={() =>
                                                                    handleRegenerateInvite(m)
                                                                }
                                                                title={`Buat Ulang Link Aktivasi untuk ${m.name}`}
                                                                className="h-9 w-9 rounded-lg p-0 text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:text-amber-400 dark:hover:bg-amber-950/50 dark:hover:text-amber-300"
                                                            >
                                                                <Link2 className="h-4 w-4" />
                                                            </Button>
                                                        ) : (
                                                            m.can_reset_password && (
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => setResetTarget(m)}
                                                                    title={`Reset kata sandi ${m.name}`}
                                                                    className="h-9 w-9 rounded-lg p-0 text-muted-foreground hover:bg-secondary hover:text-ink"
                                                                >
                                                                    <KeyRound className="h-4 w-4" />
                                                                </Button>
                                                            )
                                                        )}
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => openEdit(m)}
                                                            title={`Edit ${m.name}`}
                                                            className="h-9 w-9 rounded-lg p-0 text-muted-foreground hover:bg-secondary hover:text-ink"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => setDeleteTarget(m)}
                                                            title={`Hapus / nonaktifkan ${m.name}`}
                                                            className="h-9 w-9 rounded-lg p-0 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">
                                                        Hanya lihat
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                <PaginationBar pagination={pagination} label="anggota" />
            </div>

            {/* Create / Edit Modal */}
            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? `Edit: ${editing.name}` : 'Tambah Anggota'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing
                                ? 'Perbarui data anggota. Jika Participant dipromosikan menjadi peran login, link aktivasi 24 jam akan dibuat otomatis.'
                                : 'Untuk peran selain Participant, sistem akan membuat link aktivasi 24 jam agar anggota mengatur kata sandi dan melengkapi profilnya sendiri.'}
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
                                <Label htmlFor="m-role">Peran di FC</Label>
                                <select
                                    id="m-role"
                                    value={form.data.role}
                                    onChange={(e) => form.setData('role', e.target.value)}
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                >
                                    {manageableRoles.map((r) => (
                                        <option key={r.value} value={r.value}>
                                            {r.label}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={form.errors.role} />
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
                                        className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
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
                                        onChange={(e) =>
                                            form.setData('family_care_id', e.target.value)
                                        }
                                        className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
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
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="m-wilayah-locked">Wilayah FC</Label>
                                    <Input
                                        id="m-wilayah-locked"
                                        readOnly
                                        disabled
                                        value={actorWilayahName ?? contextLabel}
                                        className="bg-secondary/70 text-base text-muted-foreground sm:text-sm"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="m-rayon-w">Rayon FC</Label>
                                    <select
                                        id="m-rayon-w"
                                        value={form.data.family_care_id}
                                        onChange={(e) =>
                                            form.setData('family_care_id', e.target.value)
                                        }
                                        className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                    >
                                        <option value="">-- Pilih Rayon --</option>
                                        {rayonOptions.map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.code} — {r.name}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={form.errors.family_care_id} />
                                </div>
                            </div>
                        )}

                        {scopeLevel === 'rayon' && !editing && (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="m-wilayah-r-locked">Wilayah FC</Label>
                                    <Input
                                        id="m-wilayah-r-locked"
                                        readOnly
                                        disabled
                                        value={actorWilayahName ?? '-'}
                                        className="bg-secondary/70 text-base text-muted-foreground sm:text-sm"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="m-rayon-r-locked">Rayon FC</Label>
                                    <Input
                                        id="m-rayon-r-locked"
                                        readOnly
                                        disabled
                                        value={actorRayonName ?? contextLabel}
                                        className="bg-secondary/70 text-base text-muted-foreground sm:text-sm"
                                    />
                                </div>
                            </div>
                        )}

                        {editing && (
                            <>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="m-code">ID Anggota</Label>
                                        <Input
                                            id="m-code"
                                            value={form.data.member_code}
                                            onChange={(e) =>
                                                form.setData('member_code', e.target.value)
                                            }
                                            placeholder="Auto: HM-2026-..."
                                            className="text-base sm:text-sm"
                                        />
                                        <InputError message={form.errors.member_code} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="m-dob">Tanggal Lahir</Label>
                                        <Input
                                            id="m-dob"
                                            type="date"
                                            max={todayIso}
                                            value={form.data.birth_date}
                                            onChange={(e) =>
                                                form.setData('birth_date', e.target.value)
                                            }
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
                                            onChange={(e) =>
                                                form.setData('joined_at', e.target.value)
                                            }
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

                                <div className="space-y-3 border-t border-border/70 pt-4">
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Instagram &amp; Alamat Domisili (Opsional)
                                    </p>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="m-instagram">Instagram</Label>
                                        <Input
                                            id="m-instagram"
                                            value={form.data.instagram_handle}
                                            onChange={(e) =>
                                                form.setData('instagram_handle', e.target.value)
                                            }
                                            placeholder="@username atau https://instagram.com/..."
                                            className="text-base sm:text-sm"
                                        />
                                        <InputError message={form.errors.instagram_handle} />
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="m-district">Kecamatan</Label>
                                            <AreaCombobox
                                                id="m-district"
                                                value={form.data.district}
                                                options={DISTRICT_NAMES}
                                                placeholder="Pilih kecamatan"
                                                searchPlaceholder="Cari kecamatan..."
                                                onChange={(nextDistrict) => {
                                                    const nextOptions =
                                                        getSubDistrictSuggestions(nextDistrict);
                                                    const keepSub =
                                                        !isKnownDistrict(nextDistrict) ||
                                                        nextOptions.some(
                                                            (opt) =>
                                                                opt.toLowerCase() ===
                                                                form.data.sub_district.toLowerCase(),
                                                        );
                                                    form.setData((prev) => ({
                                                        ...prev,
                                                        district: nextDistrict,
                                                        sub_district: keepSub
                                                            ? prev.sub_district
                                                            : '',
                                                    }));
                                                }}
                                            />
                                            <InputError message={form.errors.district} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="m-sub-district">
                                                Kelurahan / Desa
                                            </Label>
                                            <AreaCombobox
                                                id="m-sub-district"
                                                value={form.data.sub_district}
                                                options={subDistrictSuggestions}
                                                placeholder="Pilih kelurahan / desa"
                                                searchPlaceholder="Cari kelurahan / desa..."
                                                onChange={(nextSub) =>
                                                    form.setData('sub_district', nextSub)
                                                }
                                            />
                                            <InputError message={form.errors.sub_district} />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="m-address">
                                            Alamat Lengkap &amp; Patokan
                                        </Label>
                                        <textarea
                                            id="m-address"
                                            rows={3}
                                            value={form.data.address}
                                            onChange={(e) =>
                                                form.setData('address', e.target.value)
                                            }
                                            placeholder="Contoh: Jl. Pandanaran No. 12, dekat minimarket"
                                            className="flex w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-sm"
                                        />
                                        <InputError message={form.errors.address} />
                                    </div>
                                </div>
                            </>
                        )}

                        {scopeLevel === 'head' && isLeaderWilayahRole && (
                            <div className="space-y-2.5 rounded-xl bg-accent/60 p-4">
                                <p className="text-xs leading-relaxed text-accent-foreground">
                                    Syarat promosi: hanya anggota yang pernah atau sedang menjabat
                                    sebagai Leader Rayon FC yang dapat diangkat menjadi Leader
                                    Wilayah FC.
                                </p>
                                <label className="flex min-h-10 cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-foreground">
                                    <Checkbox
                                        className="mt-0.5"
                                        checked={form.data.has_served_as_rayon_leader}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'has_served_as_rayon_leader',
                                                Boolean(checked),
                                            )
                                        }
                                    />
                                    <span>
                                        Konfirmasi bahwa anggota ini pernah menjabat sebagai Leader
                                        Rayon FC sebelum aplikasi ini digunakan
                                    </span>
                                </label>
                                <InputError message={form.errors.has_served_as_rayon_leader} />
                                {form.data.family_care_id !== '' && (
                                    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-xs text-foreground">
                                        <Checkbox
                                            checked={form.data.also_leader_rayon_fc}
                                            onCheckedChange={(checked) =>
                                                form.setData(
                                                    'also_leader_rayon_fc',
                                                    Boolean(checked),
                                                )
                                            }
                                        />
                                        <span>
                                            Juga menjabat sebagai Leader Rayon FC di rayon terpilih
                                        </span>
                                    </label>
                                )}
                            </div>
                        )}

                        {editing && (
                            <div className="pt-1">
                                <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-xs text-foreground">
                                    <Checkbox
                                        checked={form.data.is_active}
                                        onCheckedChange={(checked) =>
                                            form.setData('is_active', Boolean(checked))
                                        }
                                    />
                                    <span>
                                        Status Anggota Aktif (muncul di absensi &amp; kalender)
                                    </span>
                                </label>
                            </div>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setFormOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {editing ? 'Simpan Perubahan' : 'Simpan Anggota'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Member Detail Modal */}
            <Dialog
                open={detailTarget !== null}
                onOpenChange={(open) => !open && setDetailTarget(null)}
            >
                <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
                    {detailTarget && (
                        <>
                            <DialogHeader className="text-left">
                                <DialogTitle className="flex flex-wrap items-center gap-2 text-ink">
                                    <span>{detailTarget.name}</span>
                                </DialogTitle>
                                <DialogDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
                                    <span>{detailTarget.member_code}</span>
                                    <span className="inline-flex items-center gap-1.5 font-sans text-muted-foreground">
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                !detailTarget.is_active
                                                    ? 'bg-rose-500'
                                                    : detailTarget.is_pending_activation
                                                      ? 'bg-amber-500'
                                                      : 'bg-emerald-500'
                                            }`}
                                        />
                                        <span>
                                            {!detailTarget.is_active
                                                ? 'Nonaktif'
                                                : detailTarget.is_pending_activation
                                                  ? 'Menunggu aktivasi'
                                                  : 'Aktif'}
                                        </span>
                                    </span>
                                </DialogDescription>
                            </DialogHeader>

                            <div className="divide-y divide-border/70 border-y border-border/70 text-sm">
                                <div className="py-3">
                                    <p className="text-xs text-muted-foreground">Peran &amp; Penempatan</p>
                                    <p className="mt-1 font-medium text-ink">
                                        {detailTarget.roles.map((r) => r.label).join(' · ')}
                                    </p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {detailTarget.family_care_name ?? 'Belum ditempatkan di Rayon'}
                                        {detailTarget.wilayah_name
                                            ? ` · ${detailTarget.wilayah_name}`
                                            : ''}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between gap-3 py-3">
                                    <div className="min-w-0">
                                        <p className="text-xs text-muted-foreground">No. HP / WA</p>
                                        <p className="mt-1 font-mono text-sm tabular-nums text-foreground">
                                            {detailTarget.phone ?? 'Belum diisi'}
                                        </p>
                                    </div>
                                    {detailTarget.whatsapp_url && (
                                        <a
                                            href={detailTarget.whatsapp_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-secondary px-3 text-xs font-medium text-ink hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9"
                                        >
                                            <MessageCircle className="h-4 w-4 text-primary" />
                                            <span>Chat WA</span>
                                        </a>
                                    )}
                                </div>

                                <div className="flex items-center justify-between gap-3 py-3">
                                    <div className="min-w-0">
                                        <p className="text-xs text-muted-foreground">Instagram</p>
                                        {detailTarget.instagram_handle &&
                                        detailTarget.instagram_url ? (
                                            <a
                                                href={detailTarget.instagram_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mt-1 inline-flex items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                            >
                                                <AtSign className="h-4 w-4 shrink-0" />
                                                <span className="truncate">
                                                    {detailTarget.instagram_handle}
                                                </span>
                                                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                            </a>
                                        ) : (
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                Belum diisi
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2.5 py-3">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Alamat Domisili
                                        </p>
                                        <p className="mt-1 text-sm leading-relaxed text-foreground">
                                            {detailTarget.formatted_address ?? 'Belum diisi'}
                                        </p>
                                    </div>
                                    {detailTarget.google_maps_url && (
                                        <a
                                            href={detailTarget.google_maps_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-secondary px-3 text-xs font-medium text-ink hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9"
                                        >
                                            <MapPin className="h-4 w-4 text-primary" />
                                            <span>Cari di Maps</span>
                                            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                                        </a>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-2">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Email</p>
                                        <p className="mt-1 truncate text-sm text-foreground">
                                            {detailTarget.email ?? '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Tanggal Lahir
                                        </p>
                                        <p className="mt-1 text-sm tabular-nums text-foreground">
                                            {detailTarget.birth_date_formatted ?? '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Tanggal Bergabung
                                        </p>
                                        <p className="mt-1 text-sm tabular-nums text-foreground">
                                            {detailTarget.joined_at_formatted}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setDetailTarget(null)}
                                >
                                    Tutup
                                </Button>
                                {detailTarget.can_edit && (
                                    <Button
                                        type="button"
                                        onClick={() => {
                                            const target = detailTarget;
                                            setDetailTarget(null);
                                            openEdit(target);
                                        }}
                                    >
                                        <Pencil className="h-4 w-4" />
                                        <span>Edit Anggota</span>
                                    </Button>
                                )}
                            </DialogFooter>
                        </>
                    )}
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
                description={`Buat tautan reset kata sandi sekali pakai (berlaku 1 jam) untuk ${resetTarget?.name ?? ''} (${resetTarget?.member_code ?? ''})? Kata sandi lama tetap aktif sampai pengguna menyelesaikan reset.`}
                confirmLabel="Buat Link Reset"
                processing={creatingResetLink}
                onConfirm={confirmCreateResetLink}
            />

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
