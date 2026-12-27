import { Head, Link, router } from '@inertiajs/react';
import { ArrowUpRight, MessageSquareText, Trophy } from 'lucide-react';
import * as React from 'react';

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import { getFcColor } from '@/lib/fc-colors';
import type {
    CandidateLeaderOption,
    FcColorToken,
    RayonListItem,
} from '@/types';

import { RayonManagerSection } from './Partials/RayonManagerSection';

const WilayahMembersBarChart = React.lazy(() =>
    import('./Partials/WilayahAnalyticsCharts').then((m) => ({ default: m.WilayahMembersBarChart })),
);
const WilayahMonthlyMeetsBarChart = React.lazy(() =>
    import('./Partials/WilayahAnalyticsCharts').then((m) => ({ default: m.WilayahMonthlyMeetsBarChart })),
);
const WilayahYearlyMeetsAreaChart = React.lazy(() =>
    import('./Partials/WilayahAnalyticsCharts').then((m) => ({ default: m.WilayahYearlyMeetsAreaChart })),
);

interface WilayahDashboardProps {
    selectedWilayah: {
        id: string;
        code: string;
        name: string;
        region: string | null;
        color_token: FcColorToken;
    };
    canSwitchWilayah: boolean;
    wilayahOptions: Array<{
        id: string;
        code: string;
        name: string;
        is_active: boolean;
    }>;
    monthlyFilter: string;
    yearlyFilterYear: number;
    yearlySelectedRayonId: string | null;
    kpis: {
        total_active_rayons: number;
        total_active_leaders: number;
        total_official_members: number;
        total_participants: number;
    };
    rayons: RayonListItem[];
    candidateLeaders: CandidateLeaderOption[];
    membersPerRayonSeries: Array<{
        family_care_id: string;
        code: string;
        name: string;
        leaders: number;
        members: number;
        total_members: number;
        participants: number;
    }>;
    meetsPerRayonMonthlySeries: Array<{
        family_care_id: string;
        code: string;
        name: string;
        region: string | null;
        color_token: FcColorToken;
        meets_count: number;
        total_attendance: number;
    }>;
    yearlyMeetsSeries: Array<{
        month_number: number;
        month_label: string;
        meets_count: number;
    }>;
    memberGrowthPerRayonSeries: Array<{
        family_care_id: string;
        code: string;
        name: string;
        added_count: number;
    }>;
    top5Rayons: Array<{
        family_care_id: string;
        code: string;
        name: string;
        region: string | null;
        color_token: FcColorToken;
        meets_count: number;
        total_attendance: number;
    }>;
}

export default function WilayahDashboard({
    selectedWilayah,
    canSwitchWilayah,
    wilayahOptions = [],
    monthlyFilter,
    yearlyFilterYear,
    yearlySelectedRayonId,
    kpis,
    rayons = [],
    candidateLeaders = [],
    membersPerRayonSeries = [],
    meetsPerRayonMonthlySeries = [],
    yearlyMeetsSeries = [],
    memberGrowthPerRayonSeries = [],
    top5Rayons = [],
}: WilayahDashboardProps): React.ReactElement {
    const navigateQuery = (overrides: {
        wilayah_id?: string;
        month?: string;
        year?: number;
        yearly_rayon_id?: string;
    }): void => {
        const nextWilayahId = overrides.wilayah_id ?? selectedWilayah.id;
        router.get(
            route('wilayah.dashboard'),
            {
                wilayah_id: canSwitchWilayah ? nextWilayahId : undefined,
                month: overrides.month ?? monthlyFilter,
                year: overrides.year ?? yearlyFilterYear,
                yearly_rayon_id:
                    overrides.wilayah_id !== undefined
                        ? undefined
                        : (overrides.yearly_rayon_id ?? yearlySelectedRayonId ?? undefined),
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const currentYear = new Date().getFullYear();
    const yearOptions = [currentYear - 1, currentYear, currentYear + 1];
    const maxMemberGrowth = Math.max(...memberGrowthPerRayonSeries.map((s) => s.added_count), 1);

    return (
        <AuthenticatedLayout contextLabel={selectedWilayah.name}>
            <Head title={`Wilayah ${selectedWilayah.code}`} />

            <div className="space-y-12">
                {canSwitchWilayah && (
                    <div className="flex flex-col gap-3 rounded-xl border border-lavender/60 bg-accent p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-xs font-medium text-primary">
                                Mode pantau Head Depart FC
                            </p>
                            <p className="text-xs text-foreground">
                                Pilih Wilayah FC untuk mengelola Rayon dan memantau perkembangannya
                            </p>
                        </div>
                        <select
                            aria-label="Pilih Wilayah FC"
                            value={selectedWilayah.id}
                            onChange={(e) => navigateQuery({ wilayah_id: e.target.value })}
                            className="h-11 w-full rounded-lg border border-lavender bg-card px-3 text-base font-medium text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:w-auto sm:min-w-56 sm:text-sm"
                        >
                            {wilayahOptions.map((w) => (
                                <option key={w.id} value={w.id}>
                                    {w.name} {!w.is_active ? '(Nonaktif)' : ''}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <PageHeader
                    eyebrow={selectedWilayah.region ?? selectedWilayah.code}
                    title={selectedWilayah.name}
                    description="Kelola Rayon FC dan pantau konsistensi pertemuan wilayah Anda"
                    actions={
                        <Button
                            asChild
                            variant="outline"
                            className="h-11 w-full rounded-lg bg-card sm:h-10 sm:w-auto"
                        >
                            <Link
                                href={route(
                                    'wilayah.feedback',
                                    canSwitchWilayah ? { wilayah_id: selectedWilayah.id } : {},
                                )}
                            >
                                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                                <span>Analitik Feedback</span>
                            </Link>
                        </Button>
                    }
                />

                {/* 1. Rayon & Leader Rayon Manager */}
                <RayonManagerSection
                    wilayahId={selectedWilayah.id}
                    wilayahName={selectedWilayah.name}
                    rayons={rayons}
                    candidateLeaders={candidateLeaders}
                />

                {/* 3. KPI Strip */}
                <section className="grid grid-cols-2 gap-x-4 gap-y-6 border-y border-border/80 py-6 sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0 sm:divide-x sm:divide-border/80">
                    <div className="sm:pr-5">
                        <div className="text-xs text-muted-foreground">Rayon Aktif</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                            {kpis.total_active_rayons}
                        </div>
                    </div>
                    <div className="sm:px-5">
                        <div className="text-xs text-muted-foreground">Leader Rayon Aktif</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-primary">
                            {kpis.total_active_leaders}
                        </div>
                    </div>
                    <div className="sm:px-5">
                        <div className="text-xs text-muted-foreground">Anggota Wilayah</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                            {kpis.total_official_members}
                        </div>
                    </div>
                    <div className="sm:pl-5">
                        <div className="text-xs text-muted-foreground">Participant</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                            {kpis.total_participants}
                        </div>
                    </div>
                </section>

                {/* 4. Rayon Charts */}
                <section className="space-y-10">
                    <div className="space-y-4">
                        <h3 className="font-heading text-base font-semibold text-ink">
                            Perbandingan Jumlah Anggota per Rayon
                        </h3>
                        {membersPerRayonSeries.length === 0 ? (
                            <EmptyState title="Belum ada Rayon aktif di wilayah ini" />
                        ) : (
                            <React.Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
                                <WilayahMembersBarChart data={membersPerRayonSeries} />
                            </React.Suspense>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border/80 pt-8 sm:flex-row sm:items-center sm:justify-between">
                        <h3 className="font-heading text-base font-semibold text-ink">
                            Analitik Bulanan Rayon ({monthlyFilter})
                        </h3>
                        <input
                            type="month"
                            value={monthlyFilter}
                            onChange={(e) => {
                                if (e.target.value) navigateQuery({ month: e.target.value });
                            }}
                            className="h-11 w-full rounded-lg border border-input bg-card px-3 font-mono text-base tabular-nums text-foreground sm:h-10 sm:w-auto sm:text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                        <div className="space-y-4 lg:col-span-7">
                            <h4 className="font-heading text-sm font-semibold text-ink">
                                Jumlah Meet per Rayon
                            </h4>
                            <React.Suspense fallback={<Skeleton className="h-60 w-full rounded-xl" />}>
                                <WilayahMonthlyMeetsBarChart data={meetsPerRayonMonthlySeries} />
                            </React.Suspense>
                        </div>

                        <div className="space-y-4 lg:col-span-5">
                            <h4 className="font-heading text-sm font-semibold text-ink">
                                Penambahan Anggota per Rayon
                            </h4>
                            {memberGrowthPerRayonSeries.length === 0 ? (
                                <EmptyState title="Belum ada penambahan anggota" />
                            ) : (
                                <div className="space-y-3 rounded-xl bg-secondary/65 p-4">
                                    {memberGrowthPerRayonSeries.map((item) => {
                                        const pct = Math.round((item.added_count / maxMemberGrowth) * 100);
                                        return (
                                            <div key={item.family_care_id} className="space-y-1.5">
                                                <div className="flex items-center justify-between gap-2 text-xs">
                                                    <span className="truncate font-medium text-foreground">
                                                        {item.code}
                                                        <span className="ml-1.5 font-normal text-muted-foreground">
                                                            {item.name}
                                                        </span>
                                                    </span>
                                                    <span className="shrink-0 font-mono font-medium tabular-nums text-ink">
                                                        +{item.added_count}
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5D9CC]/70">
                                                    <div
                                                        className="h-full rounded-full bg-primary transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-4 border-t border-border/80 pt-8">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <h4 className="font-heading text-base font-semibold text-ink">
                                Tren Meet Rayon 1 Tahun ({yearlyFilterYear})
                            </h4>
                            <div className="flex w-full items-center gap-2 sm:w-auto">
                                <select
                                    value={yearlySelectedRayonId ?? ''}
                                    onChange={(e) =>
                                        navigateQuery({ yearly_rayon_id: e.target.value })
                                    }
                                    className="h-11 min-w-0 flex-1 rounded-lg bg-secondary px-3 text-base font-medium text-foreground sm:h-10 sm:flex-none sm:text-sm"
                                >
                                    {rayons.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.name}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    value={yearlyFilterYear}
                                    onChange={(e) => navigateQuery({ year: Number(e.target.value) })}
                                    className="h-11 shrink-0 rounded-lg bg-secondary px-3 font-mono text-base tabular-nums text-foreground sm:h-10 sm:text-sm"
                                >
                                    {yearOptions.map((y) => (
                                        <option key={y} value={y}>
                                            {y}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <React.Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
                            <WilayahYearlyMeetsAreaChart data={yearlyMeetsSeries} />
                        </React.Suspense>
                    </div>
                </section>

                {/* 5. Top 5 Rayons */}
                <section className="space-y-4 border-t border-border/80 pt-8">
                    <div>
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                            <Trophy className="h-4 w-4" />
                            <span className="tabular-nums">Top 5 Rayon bulan {monthlyFilter}</span>
                        </p>
                        <h2 className="mt-0.5 font-heading text-lg font-semibold text-ink">
                            Rayon Paling Aktif di {selectedWilayah.code}
                        </h2>
                    </div>

                    {top5Rayons.length === 0 ? (
                        <EmptyState title="Belum ada pertemuan terlaksana pada bulan ini" />
                    ) : (
                        <div className="divide-y divide-border/70 border-t border-border/70">
                            {top5Rayons.map((r, idx) => (
                                <div key={r.family_care_id} className="flex items-center justify-between gap-4 py-4">
                                    <div className="flex min-w-0 items-baseline gap-4">
                                        <span className="w-6 shrink-0 font-mono text-sm font-semibold tabular-nums text-muted-foreground">
                                            0{idx + 1}
                                        </span>
                                        <div className="flex min-w-0 items-center gap-2">
                                            <span className={`h-2 w-2 shrink-0 rounded-full ${getFcColor(r.color_token).dot}`} />
                                            <span className="truncate font-heading text-sm font-semibold text-ink">
                                                {r.name}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="text-right font-mono tabular-nums">
                                            <div className="text-sm font-semibold text-ink">
                                                {r.meets_count} meet
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {r.total_attendance} hadir
                                            </div>
                                        </div>
                                        <Link
                                            href={route('lead.dashboard', { fc_id: r.family_care_id })}
                                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-primary sm:h-10 sm:w-10"
                                        >
                                            <ArrowUpRight className="h-4 w-4" />
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
