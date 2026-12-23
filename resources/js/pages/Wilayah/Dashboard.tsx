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
    RayonListItem,
} from '@/types';

import { RayonManagerSection } from './Partials/RayonManagerSection';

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
    calendarMonth: string;
    calendarRayonId: string;
    calendarEvents: CalendarEventItem[];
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
    calendarMonth,
    calendarRayonId,
    calendarEvents = [],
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
        calendar_month?: string;
        calendar_rayon_id?: string;
        month?: string;
        year?: number;
        yearly_rayon_id?: string;
    }): void => {
        const nextWilayahId = overrides.wilayah_id ?? selectedWilayah.id;
        router.get(
            route('wilayah.dashboard'),
            {
                wilayah_id: canSwitchWilayah ? nextWilayahId : undefined,
                calendar_month: overrides.calendar_month ?? calendarMonth,
                calendar_rayon_id:
                    overrides.wilayah_id !== undefined
                        ? undefined
                        : (overrides.calendar_rayon_id ?? calendarRayonId) === 'all'
                          ? undefined
                          : (overrides.calendar_rayon_id ?? calendarRayonId),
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

    return (
        <AuthenticatedLayout contextLabel={selectedWilayah.name}>
            <Head title={`Wilayah ${selectedWilayah.code}`} />

            <div className="space-y-12">
                {canSwitchWilayah && (
                    <div className="flex flex-col gap-2 rounded-lg bg-indigo-50/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="font-mono text-[10px] font-semibold tracking-wider text-indigo-700 uppercase">
                                Mode Pantau Head Depart FC
                            </p>
                            <p className="text-xs text-stone-600">
                                Pilih Wilayah FC untuk mengelola Rayon dan memantau perkembangannya.
                            </p>
                        </div>
                        <select
                            aria-label="Pilih Wilayah FC"
                            value={selectedWilayah.id}
                            onChange={(e) => navigateQuery({ wilayah_id: e.target.value })}
                            className="h-10 min-w-56 rounded-md border border-indigo-200 bg-white px-3 text-sm font-medium text-stone-900 focus:outline-none"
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
                    description="Kelola Rayon FC di wilayah Anda, tugaskan Leader Rayon FC, dan pantau konsistensi pertemuan setiap rayon."
                    actions={
                        <Link
                            href={route('members.index')}
                            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
                        >
                            <span>Anggota Wilayah</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    }
                />

                {/* 1. Cross-Rayon Calendar inside Wilayah */}
                <section className="space-y-4">
                    <EditorialCalendar
                        month={calendarMonth}
                        items={calendarEvents}
                        showFcPrefix={true}
                        onMonthChange={(nextMonth) => navigateQuery({ calendar_month: nextMonth })}
                        headerExtra={
                            <select
                                aria-label="Filter kalender per Rayon"
                                value={calendarRayonId}
                                onChange={(e) =>
                                    navigateQuery({ calendar_rayon_id: e.target.value })
                                }
                                className="h-10 rounded-md bg-stone-100/90 px-3 text-xs font-medium text-stone-800 focus:outline-none"
                            >
                                <option value="all">Semua Rayon ({rayons.length})</option>
                                {rayons.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.code} — {r.name}
                                    </option>
                                ))}
                            </select>
                        }
                    />
                </section>

                {/* 2. Rayon & Leader Rayon Manager */}
                <RayonManagerSection
                    wilayahId={selectedWilayah.id}
                    wilayahName={selectedWilayah.name}
                    rayons={rayons}
                    candidateLeaders={candidateLeaders}
                />

                {/* 3. KPI Strip */}
                <section className="grid grid-cols-2 gap-y-6 border-y border-stone-200/80 py-6 sm:grid-cols-4 sm:divide-x sm:divide-stone-200/80 sm:gap-y-0">
                    <div className="sm:pr-5">
                        <div className="text-xs text-stone-500">Rayon Aktif</div>
                        <div className="mt-1 font-heading text-3xl font-semibold text-stone-900">
                            {kpis.total_active_rayons}
                        </div>
                    </div>
                    <div className="sm:px-5">
                        <div className="text-xs text-stone-500">Leader Rayon Aktif</div>
                        <div className="mt-1 font-heading text-3xl font-semibold text-indigo-700">
                            {kpis.total_active_leaders}
                        </div>
                    </div>
                    <div className="sm:px-5">
                        <div className="text-xs text-stone-500">Anggota Wilayah</div>
                        <div className="mt-1 font-heading text-3xl font-semibold text-stone-900">
                            {kpis.total_official_members}
                        </div>
                    </div>
                    <div className="sm:pl-5">
                        <div className="text-xs text-stone-500">Participant</div>
                        <div className="mt-1 font-heading text-3xl font-semibold text-stone-900">
                            {kpis.total_participants}
                        </div>
                    </div>
                </section>

                {/* 4. Rayon Charts */}
                <section className="space-y-10">
                    <div className="space-y-4">
                        <h3 className="font-heading text-base font-semibold text-stone-900">
                            Perbandingan Jumlah Anggota per Rayon
                        </h3>
                        {membersPerRayonSeries.length === 0 ? (
                            <EmptyState title="Belum ada Rayon aktif di wilayah ini" />
                        ) : (
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={membersPerRayonSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                                        <XAxis dataKey="code" tick={{ fill: '#78716C', fontSize: 11 }} axisLine={{ stroke: '#E7E5E4' }} tickLine={false} />
                                        <YAxis allowDecimals={false} tick={{ fill: '#78716C', fontSize: 11 }} axisLine={false} tickLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E7E5E4', borderRadius: '8px', fontSize: '12px' }} />
                                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                                        <Bar dataKey="leaders" name="Leader Rayon" stackId="r" fill="#1C1917" />
                                        <Bar dataKey="members" name="Member FC" stackId="r" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-2 border-t border-stone-200/80 pt-8 sm:flex-row sm:items-center sm:justify-between">
                        <h3 className="font-heading text-base font-semibold text-stone-900">
                            Analitik Bulanan Rayon ({monthlyFilter})
                        </h3>
                        <input
                            type="month"
                            value={monthlyFilter}
                            onChange={(e) => {
                                if (e.target.value) navigateQuery({ month: e.target.value });
                            }}
                            className="h-10 rounded-md border border-stone-200 bg-white px-3 font-mono text-sm text-stone-800"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
                        <div className="space-y-4">
                            <h4 className="font-heading text-sm font-semibold text-stone-900">
                                Jumlah Meet per Rayon
                            </h4>
                            <div className="h-60 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={meetsPerRayonMonthlySeries} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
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
                            <h4 className="font-heading text-sm font-semibold text-stone-900">
                                Penambahan Anggota per Rayon
                            </h4>
                            <div className="h-60 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={memberGrowthPerRayonSeries} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                                        <XAxis dataKey="code" tick={{ fill: '#78716C', fontSize: 11 }} axisLine={{ stroke: '#E7E5E4' }} tickLine={false} />
                                        <YAxis allowDecimals={false} tick={{ fill: '#78716C', fontSize: 11 }} axisLine={false} tickLine={false} />
                                        <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E7E5E4', borderRadius: '8px', fontSize: '12px' }} />
                                        <Bar dataKey="added_count" name="Penambahan" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 border-t border-stone-200/80 pt-8">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <h4 className="font-heading text-base font-semibold text-stone-900">
                                Tren Meet Rayon 1 Tahun ({yearlyFilterYear})
                            </h4>
                            <div className="flex flex-wrap gap-2">
                                <select
                                    value={yearlySelectedRayonId ?? ''}
                                    onChange={(e) =>
                                        navigateQuery({ yearly_rayon_id: e.target.value })
                                    }
                                    className="h-9 rounded-md bg-stone-100/90 px-3 text-xs font-medium text-stone-800"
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
                                    className="h-9 rounded-md bg-stone-100/90 px-3 font-mono text-xs"
                                >
                                    {yearOptions.map((y) => (
                                        <option key={y} value={y}>
                                            {y}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={yearlyMeetsSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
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

                {/* 5. Top 5 Rayons */}
                <section className="space-y-4 border-t border-stone-200/80 pt-8">
                    <div>
                        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-wider text-indigo-700 uppercase">
                            <Trophy className="h-3.5 w-3.5" />
                            <span>Top 5 Rayon Bulan {monthlyFilter}</span>
                        </p>
                        <h2 className="mt-0.5 font-heading text-lg font-semibold text-stone-900">
                            Rayon Paling Aktif di {selectedWilayah.code}
                        </h2>
                    </div>

                    {top5Rayons.length === 0 ? (
                        <EmptyState title="Belum ada pertemuan terlaksana pada bulan ini" />
                    ) : (
                        <div className="divide-y divide-stone-200/70 border-t border-stone-200/70">
                            {top5Rayons.map((r, idx) => (
                                <div key={r.family_care_id} className="flex items-center justify-between gap-4 py-4">
                                    <div className="flex min-w-0 items-baseline gap-4">
                                        <span className="w-6 shrink-0 font-mono text-sm font-semibold text-stone-400">
                                            0{idx + 1}
                                        </span>
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className={`h-2 w-2 shrink-0 rounded-full ${getFcColor(r.color_token).dot}`} />
                                            <span className="truncate font-heading text-sm font-semibold text-stone-900">
                                                {r.name}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right font-mono">
                                            <div className="text-sm font-semibold text-stone-900">
                                                {r.meets_count} meet
                                            </div>
                                            <div className="text-[11px] text-stone-400">
                                                {r.total_attendance} hadir
                                            </div>
                                        </div>
                                        <Link
                                            href={route('lead.dashboard', { fc_id: r.family_care_id })}
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-900"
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
