import { Head, Link, router } from '@inertiajs/react';
import { ArrowUpRight, Trophy } from 'lucide-react';
import * as React from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

import { EditorialCalendar } from '@/components/calendar/EditorialCalendar';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import { getFcColor } from '@/lib/fc-colors';
import type {
    CalendarEventItem,
    CandidateLeaderOption,
    FcColorToken,
    WilayahListItem,
} from '@/types';

import { WilayahManagerSection } from './Partials/WilayahManagerSection';

interface HeadDashboardProps {
    calendarMonth: string;
    calendarWilayahId: string;
    calendarEvents: CalendarEventItem[];
    monthlyFilter: string;
    yearlyFilterYear: number;
    yearlySelectedWilayahId: string | null;
    kpis: {
        total_active_wilayahs: number;
        total_active_rayons: number;
        total_active_leaders: number;
        total_official_members: number;
        unaffiliated_heads_count: number;
    };
    wilayahs: WilayahListItem[];
    eligibleWilayahLeaders: CandidateLeaderOption[];
    membersPerWilayahSeries: Array<{
        wilayah_id: string;
        code: string;
        name: string;
        leaders: number;
        members: number;
        total_members: number;
        participants: number;
    }>;
    meetsPerWilayahMonthlySeries: Array<{
        wilayah_id: string;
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
    memberGrowthPerWilayahSeries: Array<{
        wilayah_id: string;
        code: string;
        name: string;
        added_count: number;
    }>;
    top5Wilayahs: Array<{
        wilayah_id: string;
        code: string;
        name: string;
        region: string | null;
        color_token: FcColorToken;
        meets_count: number;
        total_attendance: number;
    }>;
}

export default function HeadDashboard({
    calendarMonth,
    calendarWilayahId,
    calendarEvents = [],
    monthlyFilter,
    yearlyFilterYear,
    yearlySelectedWilayahId,
    kpis,
    wilayahs = [],
    eligibleWilayahLeaders = [],
    membersPerWilayahSeries = [],
    meetsPerWilayahMonthlySeries = [],
    yearlyMeetsSeries = [],
    memberGrowthPerWilayahSeries = [],
    top5Wilayahs = [],
}: HeadDashboardProps): React.ReactElement {
    const navigateQuery = (overrides: {
        calendar_month?: string;
        calendar_wilayah_id?: string;
        month?: string;
        year?: number;
        yearly_wilayah_id?: string;
    }): void => {
        router.get(
            route('head.dashboard'),
            {
                calendar_month: overrides.calendar_month ?? calendarMonth,
                calendar_wilayah_id:
                    (overrides.calendar_wilayah_id ?? calendarWilayahId) === 'all'
                        ? undefined
                        : (overrides.calendar_wilayah_id ?? calendarWilayahId),
                month: overrides.month ?? monthlyFilter,
                year: overrides.year ?? yearlyFilterYear,
                yearly_wilayah_id:
                    overrides.yearly_wilayah_id ?? yearlySelectedWilayahId ?? undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const currentYear = new Date().getFullYear();
    const yearOptions = [currentYear - 1, currentYear, currentYear + 1];
    const maxMemberGrowth = Math.max(...memberGrowthPerWilayahSeries.map((s) => s.added_count), 1);

    return (
        <AuthenticatedLayout contextLabel="Head Depart FC">
            <Head title="Head Depart FC" />

            <div className="space-y-12">
                <PageHeader
                    eyebrow="History Maker · Semarang"
                    title="Pusat Komando Family Care"
                    description="Pantau jadwal lintas wilayah, kelola struktur, dan evaluasi pertumbuhan komunitas"
                    actions={
                        <Link
                            href={route('members.index')}
                            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-medium text-ink transition-colors duration-150 hover:bg-secondary sm:h-10 sm:w-auto"
                        >
                            <span>Direktori Semua Anggota</span>
                            <ArrowUpRight className="h-4 w-4" />
                        </Link>
                    }
                />

                {/* 1. Cross-Wilayah Calendar */}
                <section className="space-y-4">
                    <EditorialCalendar
                        month={calendarMonth}
                        items={calendarEvents}
                        showFcPrefix={true}
                        onMonthChange={(nextMonth) => navigateQuery({ calendar_month: nextMonth })}
                        headerExtra={
                            <select
                                aria-label="Filter kalender per Wilayah"
                                value={calendarWilayahId}
                                onChange={(e) =>
                                    navigateQuery({ calendar_wilayah_id: e.target.value })
                                }
                                className="h-11 w-full rounded-lg bg-secondary px-3 text-base font-medium text-foreground focus:outline-none sm:h-10 sm:w-auto sm:text-sm"
                            >
                                <option value="all">Semua Wilayah ({wilayahs.length})</option>
                                {wilayahs.map((w) => (
                                    <option key={w.id} value={w.id}>
                                        {w.code} — {w.region ?? w.name}
                                    </option>
                                ))}
                            </select>
                        }
                    />
                </section>

                {/* 2. Wilayah FC & Leader Wilayah FC Manager */}
                <WilayahManagerSection
                    wilayahs={wilayahs}
                    eligibleWilayahLeaders={eligibleWilayahLeaders}
                />

                {/* 3. KPI Strip */}
                <section className="space-y-4 border-t border-border/80 pt-8">
                    <div>
                        <p className="text-xs font-medium text-muted-foreground">
                            Ringkasan departemen
                        </p>
                        <h2 className="font-heading text-lg font-semibold text-ink">
                            Dashboard Pengelolaan FC
                        </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-6 border-y border-border/80 py-6 sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0 sm:divide-x sm:divide-border/80">
                        <div className="sm:pr-5">
                            <div className="text-xs text-muted-foreground">Wilayah Aktif</div>
                            <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                                {kpis.total_active_wilayahs}
                            </div>
                        </div>

                        <div className="sm:px-5">
                            <div className="text-xs text-muted-foreground">Rayon FC Aktif</div>
                            <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                                {kpis.total_active_rayons}
                            </div>
                        </div>

                        <div className="sm:px-5">
                            <div className="text-xs text-muted-foreground">Total Leader Aktif</div>
                            <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-primary">
                                {kpis.total_active_leaders}
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground">Wilayah &amp; Rayon (unik)</div>
                        </div>

                        <div className="sm:pl-5">
                            <div className="text-xs text-muted-foreground">Total Anggota Resmi</div>
                            <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                                {kpis.total_official_members}
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground">
                                Head, Leader &amp; Member FC (unik)
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. Comparative Charts */}
                <section className="space-y-10">
                    <div className="space-y-4">
                        <div>
                            <h3 className="font-heading text-base font-semibold text-ink">
                                Perbandingan Jumlah Anggota Setiap Wilayah
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Komposisi Leader dan Member FC aktif per wilayah
                            </p>
                        </div>

                        {membersPerWilayahSeries.length === 0 ? (
                            <EmptyState title="Belum ada Wilayah aktif" />
                        ) : (
                            <div className="h-72 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={membersPerWilayahSeries}
                                        margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E5D9CC" vertical={false} />
                                        <XAxis
                                            dataKey="code"
                                            tick={{ fill: '#685B75', fontSize: 12 }}
                                            axisLine={{ stroke: '#E5D9CC' }}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tick={{ fill: '#685B75', fontSize: 12 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#FFFFFF',
                                                borderColor: '#E5D9CC',
                                                borderRadius: '8px',
                                                fontSize: '12px',
                                                color: '#23192D',
                                            }}
                                        />
                                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                                        <Bar dataKey="leaders" name="Leader" stackId="m" fill="#3D236B" />
                                        <Bar
                                            dataKey="members"
                                            name="Member FC"
                                            stackId="m"
                                            fill="#7743DB"
                                            radius={[4, 4, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border/80 pt-8 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="font-heading text-base font-semibold text-ink">
                                Analitik Bulanan Lintas Wilayah
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Filter untuk meet, penambahan anggota, dan Top 5 Wilayah
                            </p>
                        </div>
                        <input
                            type="month"
                            aria-label="Filter bulan Head FC"
                            value={monthlyFilter}
                            onChange={(e) => {
                                if (e.target.value) {
                                    navigateQuery({ month: e.target.value });
                                }
                            }}
                            className="h-11 w-full rounded-lg border border-input bg-card px-3 font-mono text-base tabular-nums text-foreground sm:h-10 sm:w-auto sm:text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                        <div className="space-y-4 lg:col-span-7">
                            <div>
                                <h4 className="font-heading text-sm font-semibold text-ink">
                                    Jumlah Meet per Wilayah ({monthlyFilter})
                                </h4>
                                <p className="text-xs text-muted-foreground">
                                    Pertemuan terlaksana (Done atau Published dengan absensi)
                                </p>
                            </div>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={meetsPerWilayahMonthlySeries}
                                        margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E5D9CC" vertical={false} />
                                        <XAxis dataKey="code" tick={{ fill: '#685B75', fontSize: 12 }} axisLine={{ stroke: '#E5D9CC' }} tickLine={false} />
                                        <YAxis allowDecimals={false} tick={{ fill: '#685B75', fontSize: 12 }} axisLine={false} tickLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5D9CC', borderRadius: '8px', fontSize: '12px', color: '#23192D' }} />
                                        <Bar dataKey="meets_count" name="Jumlah Meet" fill="#3D236B" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="space-y-4 lg:col-span-5">
                            <div>
                                <h4 className="font-heading text-sm font-semibold text-ink">
                                    Penambahan Anggota ({monthlyFilter})
                                </h4>
                                <p className="text-xs text-muted-foreground">
                                    Anggota baru &amp; promosi pada bulan terpilih
                                </p>
                            </div>
                            {memberGrowthPerWilayahSeries.length === 0 ? (
                                <EmptyState title="Belum ada penambahan anggota" />
                            ) : (
                                <div className="space-y-3 rounded-xl bg-secondary/65 p-4">
                                    {memberGrowthPerWilayahSeries.map((item) => {
                                        const pct = Math.round((item.added_count / maxMemberGrowth) * 100);
                                        return (
                                            <div key={item.wilayah_id} className="space-y-1.5">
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
                            <div>
                                <h4 className="font-heading text-base font-semibold text-ink">
                                    Tren Meet Wilayah Sepanjang 1 Tahun ({yearlyFilterYear})
                                </h4>
                                <p className="text-xs text-muted-foreground">
                                    Konsistensi pertemuan Januari hingga Desember
                                </p>
                            </div>

                            <div className="flex w-full items-center gap-2 sm:w-auto">
                                <select
                                    aria-label="Pilih Wilayah untuk grafik tahunan"
                                    value={yearlySelectedWilayahId ?? ''}
                                    onChange={(e) =>
                                        navigateQuery({ yearly_wilayah_id: e.target.value })
                                    }
                                    className="h-11 min-w-0 flex-1 rounded-lg bg-secondary px-3 text-base font-medium text-foreground focus:outline-none sm:h-10 sm:flex-none sm:text-sm"
                                >
                                    {wilayahs.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.name}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    aria-label="Pilih tahun"
                                    value={yearlyFilterYear}
                                    onChange={(e) => navigateQuery({ year: Number(e.target.value) })}
                                    className="h-11 shrink-0 rounded-lg bg-secondary px-3 font-mono text-base font-medium tabular-nums text-foreground focus:outline-none sm:h-10 sm:text-sm"
                                >
                                    {yearOptions.map((y) => (
                                        <option key={y} value={y}>
                                            {y}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="h-72 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart
                                    data={yearlyMeetsSeries}
                                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E5D9CC" vertical={false} />
                                    <XAxis dataKey="month_label" tick={{ fill: '#685B75', fontSize: 12 }} axisLine={{ stroke: '#E5D9CC' }} tickLine={false} />
                                    <YAxis allowDecimals={false} tick={{ fill: '#685B75', fontSize: 12 }} axisLine={false} tickLine={false} />
                                    <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5D9CC', borderRadius: '8px', fontSize: '12px', color: '#23192D' }} />
                                    <Area type="monotone" dataKey="meets_count" name="Jumlah Meet" stroke="#7743DB" fill="#C3ACD0" fillOpacity={0.35} strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </section>

                {/* 5. Top 5 Wilayah */}
                <section className="space-y-4 border-t border-border/80 pt-8">
                    <div>
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                            <Trophy className="h-4 w-4" />
                            <span className="tabular-nums">Top 5 bulan {monthlyFilter}</span>
                        </p>
                        <h2 className="mt-0.5 font-heading text-lg font-semibold text-ink">
                            5 Wilayah dengan Pertemuan Terbanyak
                        </h2>
                    </div>

                    {top5Wilayahs.length === 0 ? (
                        <EmptyState title="Belum ada pertemuan terlaksana pada bulan ini" />
                    ) : (
                        <div className="divide-y divide-border/70 border-t border-border/70">
                            {top5Wilayahs.map((w, idx) => (
                                <div key={w.wilayah_id} className="flex items-center justify-between gap-4 py-4">
                                    <div className="flex min-w-0 items-baseline gap-4">
                                        <span className="w-6 shrink-0 font-mono text-sm font-semibold tabular-nums text-muted-foreground">
                                            0{idx + 1}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className={`h-2 w-2 shrink-0 rounded-full ${getFcColor(w.color_token).dot}`} />
                                                <span className="truncate font-heading text-sm font-semibold text-ink">
                                                    {w.name}
                                                </span>
                                            </div>
                                            {w.region && <div className="mt-0.5 text-xs text-muted-foreground">{w.region}</div>}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="text-right">
                                            <div className="font-mono text-sm font-semibold tabular-nums text-ink">
                                                {w.meets_count} meet
                                            </div>
                                            <div className="font-mono text-xs tabular-nums text-muted-foreground">
                                                {w.total_attendance} hadir
                                            </div>
                                        </div>
                                        <Link
                                            href={route('wilayah.dashboard', { wilayah_id: w.wilayah_id })}
                                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-primary sm:h-10 sm:w-10"
                                            title={`Kelola ${w.name}`}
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
