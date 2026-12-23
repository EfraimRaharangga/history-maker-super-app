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

    return (
        <AuthenticatedLayout contextLabel="Head Depart FC">
            <Head title="Head Depart FC" />

            <div className="space-y-12">
                <PageHeader
                    eyebrow="History Maker · Semarang"
                    title="Pusat Komando Family Care"
                    description="Pantau seluruh jadwal lintas Wilayah & Rayon, kelola Wilayah FC beserta Leader Wilayah FC, serta evaluasi pertumbuhan komunitas secara menyeluruh."
                    actions={
                        <Link
                            href={route('members.index')}
                            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
                        >
                            <span>Direktori Semua Anggota</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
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
                                className="h-10 rounded-md bg-stone-100/90 px-3 text-xs font-medium text-stone-800 focus:outline-none"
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
                <section className="space-y-4 border-t border-stone-200/80 pt-8">
                    <div>
                        <p className="font-mono text-[11px] font-medium tracking-wider text-stone-400 uppercase">
                            Ringkasan Departemen
                        </p>
                        <h2 className="font-heading text-lg font-semibold text-stone-900">
                            Dashboard Pengelolaan FC
                        </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-y-6 border-y border-stone-200/80 py-6 sm:grid-cols-4 sm:divide-x sm:divide-stone-200/80 sm:gap-y-0">
                        <div className="sm:pr-5">
                            <div className="text-xs text-stone-500">Wilayah Aktif</div>
                            <div className="mt-1 font-heading text-3xl font-semibold text-stone-900">
                                {kpis.total_active_wilayahs}
                            </div>
                        </div>

                        <div className="sm:px-5">
                            <div className="text-xs text-stone-500">Rayon FC Aktif</div>
                            <div className="mt-1 font-heading text-3xl font-semibold text-stone-900">
                                {kpis.total_active_rayons}
                            </div>
                        </div>

                        <div className="sm:px-5">
                            <div className="text-xs text-stone-500">Total Leader Aktif</div>
                            <div className="mt-1 font-heading text-3xl font-semibold text-indigo-700">
                                {kpis.total_active_leaders}
                            </div>
                            <div className="mt-1 text-xs text-stone-400">Wilayah &amp; Rayon (unik)</div>
                        </div>

                        <div className="sm:pl-5">
                            <div className="text-xs text-stone-500">Total Anggota Resmi</div>
                            <div className="mt-1 font-heading text-3xl font-semibold text-stone-900">
                                {kpis.total_official_members}
                            </div>
                            <div className="mt-1 text-xs text-stone-400">
                                Head, Leader &amp; Member FC (unik)
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. Comparative Charts */}
                <section className="space-y-10">
                    <div className="space-y-4">
                        <div>
                            <h3 className="font-heading text-base font-semibold text-stone-900">
                                Perbandingan Jumlah Anggota Setiap Wilayah
                            </h3>
                            <p className="text-xs text-stone-500">
                                Komposisi Leader (Wilayah &amp; Rayon) serta Member FC aktif per wilayah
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
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                                        <XAxis
                                            dataKey="code"
                                            tick={{ fill: '#78716C', fontSize: 11 }}
                                            axisLine={{ stroke: '#E7E5E4' }}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tick={{ fill: '#78716C', fontSize: 11 }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#FFFFFF',
                                                borderColor: '#E7E5E4',
                                                borderRadius: '8px',
                                                fontSize: '12px',
                                            }}
                                        />
                                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                                        <Bar dataKey="leaders" name="Leader" stackId="m" fill="#1C1917" />
                                        <Bar
                                            dataKey="members"
                                            name="Member FC"
                                            stackId="m"
                                            fill="#4F46E5"
                                            radius={[4, 4, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-2 border-t border-stone-200/80 pt-8 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="font-heading text-base font-semibold text-stone-900">
                                Analitik Bulanan Lintas Wilayah
                            </h3>
                            <p className="text-xs text-stone-500">
                                Berlaku untuk grafik jumlah meet per Wilayah, penambahan anggota, dan Top 5 Wilayah.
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
                            className="h-10 rounded-md border border-stone-200 bg-white px-3 font-mono text-sm text-stone-800"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
                        <div className="space-y-4">
                            <div>
                                <h4 className="font-heading text-sm font-semibold text-stone-900">
                                    Jumlah Meet per Wilayah ({monthlyFilter})
                                </h4>
                                <p className="text-xs text-stone-500">
                                    Akumulasi pertemuan terlaksana (Done / Published dengan absensi)
                                </p>
                            </div>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={meetsPerWilayahMonthlySeries}
                                        margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                                        <XAxis dataKey="code" tick={{ fill: '#78716C', fontSize: 11 }} axisLine={{ stroke: '#E7E5E4' }} tickLine={false} />
                                        <YAxis allowDecimals={false} tick={{ fill: '#78716C', fontSize: 11 }} axisLine={false} tickLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E7E5E4', borderRadius: '8px', fontSize: '12px' }} />
                                        <Bar dataKey="meets_count" name="Jumlah Meet" fill="#1C1917" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <h4 className="font-heading text-sm font-semibold text-stone-900">
                                    Penambahan Anggota per Wilayah ({monthlyFilter})
                                </h4>
                                <p className="text-xs text-stone-500">
                                    Anggota baru &amp; promosi ke Member/Leader pada bulan terpilih
                                </p>
                            </div>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={memberGrowthPerWilayahSeries}
                                        margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                                        <XAxis dataKey="code" tick={{ fill: '#78716C', fontSize: 11 }} axisLine={{ stroke: '#E7E5E4' }} tickLine={false} />
                                        <YAxis allowDecimals={false} tick={{ fill: '#78716C', fontSize: 11 }} axisLine={false} tickLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E7E5E4', borderRadius: '8px', fontSize: '12px' }} />
                                        <Bar dataKey="added_count" name="Penambahan Anggota" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 border-t border-stone-200/80 pt-8">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <h4 className="font-heading text-base font-semibold text-stone-900">
                                    Tren Meet Wilayah Sepanjang 1 Tahun ({yearlyFilterYear})
                                </h4>
                                <p className="text-xs text-stone-500">
                                    Pilih wilayah untuk melihat konsistensi pertemuan Januari hingga Desember
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <select
                                    aria-label="Pilih Wilayah untuk grafik tahunan"
                                    value={yearlySelectedWilayahId ?? ''}
                                    onChange={(e) =>
                                        navigateQuery({ yearly_wilayah_id: e.target.value })
                                    }
                                    className="h-9 rounded-md bg-stone-100/90 px-3 text-xs font-medium text-stone-800 focus:outline-none"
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
                                    className="h-9 rounded-md bg-stone-100/90 px-3 font-mono text-xs font-medium text-stone-800 focus:outline-none"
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
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                                    <XAxis dataKey="month_label" tick={{ fill: '#78716C', fontSize: 11 }} axisLine={{ stroke: '#E7E5E4' }} tickLine={false} />
                                    <YAxis allowDecimals={false} tick={{ fill: '#78716C', fontSize: 11 }} axisLine={false} tickLine={false} />
                                    <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E7E5E4', borderRadius: '8px', fontSize: '12px' }} />
                                    <Area type="monotone" dataKey="meets_count" name="Jumlah Meet" stroke="#4F46E5" fill="#EEF2FF" strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </section>

                {/* 5. Top 5 Wilayah */}
                <section className="space-y-4 border-t border-stone-200/80 pt-8">
                    <div>
                        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-wider text-indigo-700 uppercase">
                            <Trophy className="h-3.5 w-3.5" />
                            <span>Top 5 Bulan {monthlyFilter}</span>
                        </p>
                        <h2 className="mt-0.5 font-heading text-lg font-semibold text-stone-900">
                            5 Wilayah dengan Pertemuan Terbanyak
                        </h2>
                    </div>

                    {top5Wilayahs.length === 0 ? (
                        <EmptyState title="Belum ada pertemuan terlaksana pada bulan ini" />
                    ) : (
                        <div className="divide-y divide-stone-200/70 border-t border-stone-200/70">
                            {top5Wilayahs.map((w, idx) => (
                                <div key={w.wilayah_id} className="flex items-center justify-between gap-4 py-4">
                                    <div className="flex min-w-0 items-baseline gap-4">
                                        <span className="w-6 shrink-0 font-mono text-sm font-semibold text-stone-400">
                                            0{idx + 1}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className={`h-2 w-2 shrink-0 rounded-full ${getFcColor(w.color_token).dot}`} />
                                                <span className="truncate font-heading text-sm font-semibold text-stone-900">
                                                    {w.name}
                                                </span>
                                            </div>
                                            {w.region && <div className="mt-0.5 text-xs text-stone-500">{w.region}</div>}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <div className="font-mono text-sm font-semibold text-stone-900">
                                                {w.meets_count} meet
                                            </div>
                                            <div className="font-mono text-[11px] text-stone-400">
                                                {w.total_attendance} total hadir
                                            </div>
                                        </div>
                                        <Link
                                            href={route('wilayah.dashboard', { wilayah_id: w.wilayah_id })}
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-900"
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
