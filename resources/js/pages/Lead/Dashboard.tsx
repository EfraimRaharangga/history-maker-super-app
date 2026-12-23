import { Head, router } from '@inertiajs/react';
import { Cake } from 'lucide-react';
import * as React from 'react';
import {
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
import { Checkbox } from '@/components/ui/checkbox';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { CalendarEventItem, FcColorToken } from '@/types';

interface LeadDashboardProps {
    selectedFamilyCare: {
        id: string;
        code: string;
        name: string;
        region: string | null;
        wilayah_name?: string | null;
        color_token: FcColorToken;
        regular_schedule: string | null;
    };
    canSwitchFamilyCare: boolean;
    switchMode: 'head' | 'wilayah' | 'none';
    familyCareOptions: Array<{
        id: string;
        code: string;
        name: string;
        wilayah_name?: string | null;
        is_active: boolean;
    }>;
    calendarMonth: string;
    calendarEvents: CalendarEventItem[];
    showParticipantBirthdays: boolean;
    chartMonth: string;
    kpis: {
        leaders_count: number;
        members_count: number;
        participants_count: number;
        meets_in_month: number;
        avg_attendance_in_month: number;
    };
    attendanceSeries: Array<{
        event_id: string;
        title: string;
        short_title: string;
        date_label: string;
        leader_rayon_fc: number;
        member_fc: number;
        participant: number;
        total_present: number;
    }>;
}

export default function LeadDashboard({
    selectedFamilyCare,
    canSwitchFamilyCare,
    switchMode,
    familyCareOptions = [],
    calendarMonth,
    calendarEvents = [],
    showParticipantBirthdays,
    chartMonth,
    kpis,
    attendanceSeries = [],
}: LeadDashboardProps): React.ReactElement {
    const navigateQuery = (overrides: {
        fc_id?: string;
        calendar_month?: string;
        chart_month?: string;
        show_participant_birthdays?: boolean;
    }): void => {
        const nextFcId = overrides.fc_id ?? selectedFamilyCare.id;
        const nextCalMonth = overrides.calendar_month ?? calendarMonth;
        const nextChartMonth = overrides.chart_month ?? chartMonth;
        const nextShowPart =
            overrides.show_participant_birthdays !== undefined
                ? overrides.show_participant_birthdays
                : showParticipantBirthdays;

        router.get(
            route('lead.dashboard'),
            {
                fc_id: canSwitchFamilyCare ? nextFcId : undefined,
                calendar_month: nextCalMonth,
                chart_month: nextChartMonth,
                show_participant_birthdays: nextShowPart ? '1' : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <AuthenticatedLayout contextLabel={selectedFamilyCare.name}>
            <Head title={`Beranda ${selectedFamilyCare.code}`} />

            <div className="space-y-10">
                {canSwitchFamilyCare && (
                    <div className="flex flex-col gap-2 rounded-lg bg-indigo-50/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="font-mono text-[10px] font-semibold tracking-wider text-indigo-700 uppercase">
                                {switchMode === 'head'
                                    ? 'Mode Pantau Head Depart FC'
                                    : 'Mode Pantau Leader Wilayah FC'}
                            </p>
                            <p className="text-xs text-stone-600">
                                Pilih Rayon FC untuk meninjau kalender, ulang tahun anggota, dan kehadiran pertemuan.
                            </p>
                        </div>
                        <select
                            aria-label="Pilih Rayon FC"
                            value={selectedFamilyCare.id}
                            onChange={(e) => navigateQuery({ fc_id: e.target.value })}
                            className="h-10 min-w-60 rounded-md border border-indigo-200 bg-white px-3 text-sm font-medium text-stone-900 focus:outline-none"
                        >
                            {familyCareOptions.map((fc) => (
                                <option key={fc.id} value={fc.id}>
                                    {fc.name}
                                    {switchMode === 'head' && fc.wilayah_name
                                        ? ` (${fc.wilayah_name})`
                                        : ''}
                                    {!fc.is_active ? ' (Nonaktif)' : ''}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <PageHeader
                    eyebrow={
                        [selectedFamilyCare.wilayah_name, selectedFamilyCare.region]
                            .filter(Boolean)
                            .join(' · ') || selectedFamilyCare.code
                    }
                    title={selectedFamilyCare.name}
                    description={
                        selectedFamilyCare.regular_schedule
                            ? `Jadwal rutin: ${selectedFamilyCare.regular_schedule}`
                            : 'Kalender pertemuan, ulang tahun anggota, dan kehadiran bulanan Rayon FC.'
                    }
                />

                {/* 1. Rayon Calendar */}
                <section>
                    <EditorialCalendar
                        month={calendarMonth}
                        items={calendarEvents}
                        onMonthChange={(nextMonth) => navigateQuery({ calendar_month: nextMonth })}
                        headerExtra={
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-stone-100/80 px-3 py-2 text-xs text-stone-700">
                                <Checkbox
                                    checked={showParticipantBirthdays}
                                    onCheckedChange={(checked) =>
                                        navigateQuery({
                                            show_participant_birthdays: Boolean(checked),
                                        })
                                    }
                                />
                                <Cake className="h-3.5 w-3.5 text-amber-600" />
                                <span>Tampilkan ulang tahun Participant</span>
                            </label>
                        }
                    />
                </section>

                {/* 2. Unboxed KPI Strip (No Star Rating) */}
                <section className="grid grid-cols-2 gap-y-5 border-y border-stone-200/80 py-6 sm:grid-cols-4 sm:divide-x sm:divide-stone-200/80 sm:gap-y-0">
                    <div className="sm:pr-6">
                        <div className="text-xs text-stone-500">Member FC</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tracking-tight text-stone-900">
                            {kpis.members_count}
                        </div>
                        <div className="mt-1 text-xs text-stone-400">
                            +{kpis.leaders_count} Leader Rayon FC
                        </div>
                    </div>

                    <div className="sm:px-6">
                        <div className="text-xs text-stone-500">Participant (Tamu)</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tracking-tight text-indigo-700">
                            {kpis.participants_count}
                        </div>
                        <div className="mt-1 text-xs text-stone-400">Tercatat di rayon ini</div>
                    </div>

                    <div className="sm:px-6">
                        <div className="text-xs text-stone-500">Meet Bulan Terpilih</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tracking-tight text-stone-900">
                            {kpis.meets_in_month}
                        </div>
                        <div className="mt-1 font-mono text-xs text-stone-400">{chartMonth}</div>
                    </div>

                    <div className="sm:pl-6">
                        <div className="text-xs text-stone-500">Rata-rata Hadir / Meet</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tracking-tight text-stone-900">
                            {kpis.avg_attendance_in_month.toFixed(1)}
                        </div>
                        <div className="mt-1 text-xs text-stone-400">Bulan {chartMonth}</div>
                    </div>
                </section>

                {/* 3. Monthly Attendance Chart (Star Rating Chart Removed in v0.2.0) */}
                <section className="space-y-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="font-heading text-lg font-semibold text-stone-900">
                                Jumlah Kehadiran per Pertemuan
                            </h2>
                            <p className="text-xs text-stone-500">
                                Komposisi Leader Rayon FC, Member FC, dan Participant yang hadir pada bulan {chartMonth}
                            </p>
                        </div>
                        <input
                            type="month"
                            aria-label="Filter bulan grafik kehadiran"
                            value={chartMonth}
                            onChange={(e) => {
                                if (e.target.value) {
                                    navigateQuery({ chart_month: e.target.value });
                                }
                            }}
                            className="h-10 rounded-md border border-stone-200 bg-white px-3 font-mono text-sm text-stone-800"
                        />
                    </div>

                    {attendanceSeries.length === 0 ? (
                        <EmptyState
                            title="Belum ada pertemuan terlaksana di bulan ini"
                            description="Pilih bulan lain atau catat kehadiran pertemuan rayon terlebih dahulu."
                        />
                    ) : (
                        <div className="h-72 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={attendanceSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                                    <XAxis
                                        dataKey="date_label"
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
                                    <Bar dataKey="leader_rayon_fc" name="Leader Rayon FC" stackId="a" fill="#1C1917" />
                                    <Bar dataKey="member_fc" name="Member FC" stackId="a" fill="#4F46E5" />
                                    <Bar
                                        dataKey="participant"
                                        name="Participant"
                                        stackId="a"
                                        fill="#A8A29E"
                                        radius={[4, 4, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
