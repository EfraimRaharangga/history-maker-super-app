import { Head, Link, router } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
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

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { FcColorToken } from '@/types';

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
    chartMonth,
    kpis,
    attendanceSeries = [],
}: LeadDashboardProps): React.ReactElement {
    const navigateQuery = (overrides: {
        fc_id?: string;
        chart_month?: string;
    }): void => {
        const nextFcId = overrides.fc_id ?? selectedFamilyCare.id;
        const nextChartMonth = overrides.chart_month ?? chartMonth;

        router.get(
            route('lead.dashboard'),
            {
                fc_id: canSwitchFamilyCare ? nextFcId : undefined,
                chart_month: nextChartMonth,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <AuthenticatedLayout contextLabel={selectedFamilyCare.name}>
            <Head title={`Beranda ${selectedFamilyCare.code}`} />

            <div className="space-y-10">
                {canSwitchFamilyCare && (
                    <div className="flex flex-col gap-3 rounded-xl border border-lavender/60 bg-accent p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-xs font-medium text-primary">
                                {switchMode === 'head'
                                    ? 'Mode pantau Head Depart FC'
                                    : 'Mode pantau Leader Wilayah FC'}
                            </p>
                            <p className="text-xs text-foreground">
                                Pilih Rayon FC untuk meninjau ringkasan anggota dan kehadiran
                            </p>
                        </div>
                        <select
                            aria-label="Pilih Rayon FC"
                            value={selectedFamilyCare.id}
                            onChange={(e) => navigateQuery({ fc_id: e.target.value })}
                            className="h-11 w-full rounded-lg border border-lavender bg-card px-3 text-base font-medium text-ink focus:outline-none sm:h-10 sm:w-auto sm:min-w-60 sm:text-sm"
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
                            : 'Ringkasan anggota dan kehadiran bulanan Rayon FC'
                    }
                    actions={
                        <Link
                            href={route('events.index')}
                            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-medium text-ink transition-colors duration-150 hover:bg-secondary sm:h-10 sm:w-auto"
                        >
                            <span>Kalender &amp; Acara</span>
                            <ArrowUpRight className="h-4 w-4" />
                        </Link>
                    }
                />

                {/* 1. Unboxed KPI Strip (No Star Rating) */}
                <section className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-border/80 py-6 sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0 sm:divide-x sm:divide-border/80">
                    <div className="sm:pr-6">
                        <div className="text-xs text-muted-foreground">Member FC</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums tracking-tight text-ink">
                            {kpis.members_count}
                        </div>
                        <div className="mt-1 text-xs tabular-nums text-muted-foreground">
                            +{kpis.leaders_count} Leader Rayon FC
                        </div>
                    </div>

                    <div className="sm:px-6">
                        <div className="text-xs text-muted-foreground">Participant (Tamu)</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums tracking-tight text-primary">
                            {kpis.participants_count}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">Tercatat di rayon ini</div>
                    </div>

                    <div className="sm:px-6">
                        <div className="text-xs text-muted-foreground">Meet Bulan Terpilih</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums tracking-tight text-ink">
                            {kpis.meets_in_month}
                        </div>
                        <div className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">{chartMonth}</div>
                    </div>

                    <div className="sm:pl-6">
                        <div className="text-xs text-muted-foreground">Rata-rata Hadir / Meet</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums tracking-tight text-ink">
                            {kpis.avg_attendance_in_month.toFixed(1)}
                        </div>
                        <div className="mt-1 text-xs tabular-nums text-muted-foreground">Bulan {chartMonth}</div>
                    </div>
                </section>

                {/* 3. Monthly Attendance Chart (Star Rating Chart Removed in v0.2.0) */}
                <section className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="font-heading text-lg font-semibold text-ink">
                                Jumlah Kehadiran per Pertemuan
                            </h2>
                            <p className="text-xs tabular-nums text-muted-foreground">
                                Komposisi kehadiran pada bulan {chartMonth}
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
                            className="h-11 w-full rounded-lg border border-input bg-card px-3 font-mono text-base tabular-nums text-foreground sm:h-10 sm:w-auto sm:text-sm"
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
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E5D9CC" vertical={false} />
                                    <XAxis
                                        dataKey="date_label"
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
                                    <Bar dataKey="leader_rayon_fc" name="Leader Rayon FC" stackId="a" fill="#3D236B" />
                                    <Bar dataKey="member_fc" name="Member FC" stackId="a" fill="#7743DB" />
                                    <Bar
                                        dataKey="participant"
                                        name="Participant"
                                        stackId="a"
                                        fill="#C3ACD0"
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
