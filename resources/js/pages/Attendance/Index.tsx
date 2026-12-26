import { Head, Link, router } from '@inertiajs/react';
import { flexRender } from '@tanstack/react-table';
import {
    getCoreRowModel,
    type LegacyColumnDef,
    useLegacyTable,
} from '@tanstack/react-table/legacy';
import {
    ArrowRight,
    ClipboardCheck,
    MessageCircle,
    Search,
    Users,
} from 'lucide-react';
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
import type { AttendanceStatusValue, EventTypeItem, ReadyAttendanceEvent } from '@/types';

interface RadarMemberStat {
    user_id: string;
    name: string;
    phone: string | null;
    whatsapp_url: string | null;
    role_bucket: string;
    role_label: string;
    joined_at_formatted: string;
    is_within_grace_period: boolean;
    eligible_count: number;
    present_count: number;
    absent_count: number;
    excused_count: number;
    attendance_rate: number;
}

interface MatrixRow extends RadarMemberStat {
    statuses: Record<string, AttendanceStatusValue | null>;
}

interface AttendanceIndexProps {
    familyCareName: string;
    readyEvents: ReadyAttendanceEvent[];
    kpis: {
        total_events_held: number;
        average_attendance_rate: number;
        average_newcomers_per_session: number;
        total_active_members: number;
    };
    chartSeries: Array<{
        event_id: string;
        short_label: string;
        title: string;
        event_date: string;
        type_label: string;
        leader_rayon_fc: number;
        member_fc: number;
        participant: number;
        total_present: number;
    }>;
    shepherdRadar: {
        member_top_5: RadarMemberStat[];
        member_bottom_5: RadarMemberStat[];
        participant_top_5: RadarMemberStat[];
        participant_bottom_5: RadarMemberStat[];
    };
    matrixEvents: Array<{
        id: string;
        title: string;
        short_title: string;
        date_short: string;
        type_label: string;
        status: string;
    }>;
    matrixRows: MatrixRow[];
    eventTypes: EventTypeItem[];
    filters: {
        period: string;
        event_type_id: string;
    };
}

export default function AttendanceIndex({
    familyCareName,
    readyEvents = [],
    kpis,
    chartSeries = [],
    shepherdRadar,
    matrixEvents = [],
    matrixRows = [],
    eventTypes = [],
    filters,
}: AttendanceIndexProps): React.ReactElement {
    const [matrixSearch, setMatrixSearch] = React.useState('');

    const applyFilters = (overrides: Partial<AttendanceIndexProps['filters']>): void => {
        const next = {
            period: overrides.period ?? filters?.period ?? '90d',
            event_type_id: overrides.event_type_id ?? filters?.event_type_id ?? 'all',
        };
        router.get(
            route('attendance.index'),
            {
                period: next.period,
                event_type_id: next.event_type_id === 'all' ? undefined : next.event_type_id,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const filteredMatrixRows = React.useMemo(() => {
        const q = matrixSearch.trim().toLowerCase();
        if (q === '') return matrixRows;
        return matrixRows.filter(
            (r) => r.name.toLowerCase().includes(q) || r.role_label.toLowerCase().includes(q),
        );
    }, [matrixRows, matrixSearch]);

    const renderStatusText = (status: AttendanceStatusValue | null | undefined): React.ReactElement => {
        if (status === 'present') {
            return (
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Hadir
                </span>
            );
        }
        if (status === 'excused') {
            return (
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    Izin
                </span>
            );
        }
        if (status === 'absent') {
            return (
                <span className="inline-flex items-center gap-1.5 text-xs text-rose-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    Absen
                </span>
            );
        }
        return <span className="font-mono text-xs text-muted-foreground/50">-</span>;
    };

    const columns = React.useMemo<LegacyColumnDef<MatrixRow>[]>(() => {
        const baseCols: LegacyColumnDef<MatrixRow>[] = [
            {
                id: 'member',
                header: 'Anggota',
                cell: ({ row }) => (
                    <div className="min-w-36">
                        <div className="font-medium text-ink">{row.original.name}</div>
                        <div className="text-xs text-muted-foreground">{row.original.role_label}</div>
                    </div>
                ),
            },
        ];

        const eventCols: LegacyColumnDef<MatrixRow>[] = matrixEvents.map((ev) => ({
            id: `event-${ev.id}`,
            header: () => (
                <div className="min-w-20 text-center">
                    <div className="font-mono text-xs tabular-nums text-muted-foreground">{ev.date_short}</div>
                    <div className="truncate font-sans text-xs font-medium text-foreground" title={ev.title}>
                        {ev.short_title}
                    </div>
                </div>
            ),
            cell: ({ row }) => (
                <div className="text-center">{renderStatusText(row.original.statuses[ev.id])}</div>
            ),
        }));

        const rateCol: LegacyColumnDef<MatrixRow> = {
            id: 'rate',
            header: () => <div className="text-right">Kehadiran</div>,
            cell: ({ row }) => (
                <div className="text-right font-mono text-xs font-medium tabular-nums text-foreground">
                    {row.original.eligible_count > 0
                        ? `${row.original.attendance_rate.toFixed(0)}% (${row.original.present_count}/${row.original.eligible_count})`
                        : '-'}
                </div>
            ),
        };

        return [...baseCols, ...eventCols, rateCol];
    }, [matrixEvents]);

    const table = useLegacyTable({
        data: filteredMatrixRows,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    const renderRadarList = (
        title: string,
        subtitle: string,
        items: RadarMemberStat[],
        emptyText: string,
        showWa: boolean,
        footerNote?: string,
    ): React.ReactElement => (
        <div>
            <div className="mb-3 flex items-baseline justify-between gap-2">
                <h3 className="font-heading text-base font-semibold text-ink">{title}</h3>
                <span className={`shrink-0 text-xs ${showWa ? 'text-amber-700' : 'text-muted-foreground'}`}>
                    {subtitle}
                </span>
            </div>

            {items.length === 0 ? (
                <p className="border-t border-border/70 py-6 text-sm text-muted-foreground">{emptyText}</p>
            ) : (
                <div className="divide-y divide-border/70 border-t border-border/70">
                    {items.map((item, idx) => (
                        <div key={item.user_id} className="flex items-center justify-between gap-3 py-3.5">
                            <div className="flex min-w-0 items-baseline gap-3">
                                <span className="w-5 shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                                    {idx + 1}.
                                </span>
                                <div className="min-w-0">
                                    <div className="truncate text-sm font-medium text-ink">
                                        {item.name}
                                    </div>
                                    <div className="text-xs tabular-nums text-muted-foreground">
                                        {item.present_count}/{item.eligible_count} hadir (
                                        {item.attendance_rate.toFixed(0)}%)
                                    </div>
                                </div>
                            </div>

                            {showWa ? (
                                item.whatsapp_url ? (
                                    <a
                                        href={item.whatsapp_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-secondary px-3 text-xs font-medium text-ink transition-colors duration-150 hover:bg-[#EFE4D6] sm:min-h-9"
                                    >
                                        <MessageCircle className="h-4 w-4" />
                                        <span>Sapa WA</span>
                                    </a>
                                ) : (
                                    <span className="shrink-0 text-xs text-muted-foreground">Tanpa WA</span>
                                )
                            ) : (
                                <span className="shrink-0 font-mono text-sm font-medium tabular-nums text-foreground">
                                    {item.attendance_rate.toFixed(0)}%
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {footerNote && <p className="mt-2 text-xs text-muted-foreground">{footerNote}</p>}
        </div>
    );

    return (
        <AuthenticatedLayout contextLabel={familyCareName}>
            <Head title="Kelola Absensi" />

            <div className="space-y-10">
                <PageHeader
                    eyebrow={familyCareName}
                    title="Absensi & Radar Gembala"
                    description="Catat kehadiran langsung, pantau tren, dan temukan anggota yang perlu disapa"
                />

                {/* NEW SECTION (Before First Chart): Events Ready for Attendance */}
                <section className="space-y-3 rounded-xl bg-secondary/85 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <ClipboardCheck className="h-4 w-4 text-primary" />
                            <h2 className="font-heading text-sm font-semibold tabular-nums text-ink">
                                Event Siap Absen ({readyEvents.length})
                            </h2>
                        </div>
                        <span className="text-xs text-muted-foreground">
                            Pilih acara untuk mulai check-in
                        </span>
                    </div>

                    {readyEvents.length === 0 ? (
                        <p className="rounded-lg bg-card px-4 py-4 text-xs text-muted-foreground">
                            Belum ada acara berstatus <strong>Published</strong>. Ubah status acara menjadi Published di menu{' '}
                            <Link href={route('events.index')} className="font-medium text-primary underline">
                                Acara FC
                            </Link>{' '}
                            untuk membuka absensi.
                        </p>
                    ) : (
                        <div className="divide-y divide-border/70 rounded-lg bg-card">
                            {readyEvents.map((ev) => (
                                <Link
                                    key={ev.id}
                                    href={ev.attendance_url}
                                    className="group flex flex-col gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-background sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            <span>{ev.event_type_name}</span>
                                            <span>·</span>
                                            <span className="font-mono tabular-nums">{ev.event_date_formatted}</span>
                                        </div>
                                        <div className="mt-0.5 truncate font-heading text-sm font-semibold text-ink group-hover:text-primary">
                                            {ev.title}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium tabular-nums text-emerald-700">
                                            <Users className="h-4 w-4" />
                                            {ev.present_count} hadir
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                                            <span>Buka Absen</span>
                                            <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* Inline Filter Row */}
                <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
                    <select
                        aria-label="Rentang waktu"
                        value={filters?.period ?? '90d'}
                        onChange={(e) => applyFilters({ period: e.target.value })}
                        className="h-11 w-full rounded-lg bg-secondary px-3 text-base text-foreground focus:outline-none sm:h-10 sm:w-auto sm:text-sm"
                    >
                        <option value="30d">30 Hari Terakhir</option>
                        <option value="90d">3 Bulan Terakhir (90 Hari)</option>
                        <option value="180d">6 Bulan Terakhir (180 Hari)</option>
                        <option value="all">Semua Riwayat</option>
                    </select>

                    <select
                        aria-label="Jenis acara"
                        value={filters?.event_type_id ?? 'all'}
                        onChange={(e) => applyFilters({ event_type_id: e.target.value })}
                        className="h-11 w-full rounded-lg bg-secondary px-3 text-base text-foreground focus:outline-none sm:h-10 sm:w-auto sm:text-sm"
                    >
                        <option value="all">Semua Jenis Acara</option>
                        {eventTypes.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Unboxed KPI Strip */}
                <section className="grid grid-cols-1 gap-x-4 gap-y-5 border-y border-border/80 py-6 sm:grid-cols-3 sm:gap-x-0 sm:gap-y-0 sm:divide-x sm:divide-border/80">
                    <div className="sm:pr-6">
                        <div className="text-xs text-muted-foreground">Total Pertemuan Terlaksana</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                            {kpis?.total_events_held ?? 0}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">Selesai / tercatat absensi</div>
                    </div>
                    <div className="sm:px-6">
                        <div className="text-xs text-muted-foreground">Rata-rata Kehadiran</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-primary">
                            {(kpis?.average_attendance_rate ?? 0).toFixed(1)}%
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">Dihitung sejak tanggal bergabung</div>
                    </div>
                    <div className="sm:pl-6">
                        <div className="text-xs text-muted-foreground">Rata-rata Participant / Sesi</div>
                        <div className="mt-1 font-heading text-3xl font-semibold tabular-nums text-ink">
                            {(kpis?.average_newcomers_per_session ?? 0).toFixed(1)}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">Tamu baru hadir per pertemuan</div>
                    </div>
                </section>

                {/* First Chart: Attendance Stacked Bar by Role */}
                <section className="space-y-4">
                    <div className="flex items-baseline justify-between gap-2">
                        <div>
                            <h2 className="font-heading text-base font-semibold text-ink">
                                Tren Kehadiran per Peran
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Distribusi Leader Rayon FC, Member FC, dan Participant per pertemuan
                            </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                            {chartSeries.length} sesi
                        </span>
                    </div>

                    {chartSeries.length === 0 ? (
                        <EmptyState
                            title="Belum ada data kehadiran pada periode ini"
                            description="Catat kehadiran melalui section Event Siap Absen di atas untuk mulai memantau tren."
                        />
                    ) : (
                        <div className="h-72 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E5D9CC" vertical={false} />
                                    <XAxis
                                        dataKey="event_date"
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

                {/* Shepherd Radar */}
                <section className="space-y-6 border-t border-border/80 pt-8">
                    <div>
                        <h2 className="font-heading text-lg font-semibold text-ink">
                            Shepherd Radar (Member FC &amp; Participant)
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Leader Rayon FC dikecualikan agar penggembalaan fokus pada konsistensi Member FC dan penjangkauan Participant.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
                        {renderRadarList(
                            'Member FC — Top 5 Paling Konsisten',
                            'Konsisten',
                            shepherdRadar?.member_top_5 ?? [],
                            'Belum ada data kehadiran Member FC.',
                            false,
                        )}
                        {renderRadarList(
                            'Member FC — Perlu Disapa',
                            'Prioritas pastoral',
                            shepherdRadar?.member_bottom_5 ?? [],
                            'Belum ada Member FC yang perlu tindak lanjut.',
                            true,
                        )}
                        {renderRadarList(
                            'Participant — Top 5 Paling Rajin',
                            'Kandidat Member FC',
                            shepherdRadar?.participant_top_5 ?? [],
                            'Belum ada data kehadiran Participant.',
                            false,
                            'Tamu yang konsisten hadir siap diajak bertumbuh menjadi Member FC.',
                        )}
                        {renderRadarList(
                            'Participant — Perlu Disapa (> 14 Hari)',
                            'Follow-up',
                            shepherdRadar?.participant_bottom_5 ?? [],
                            'Tidak ada Participant > 14 hari yang jarang hadir.',
                            true,
                            'Tamu yang baru bergabung < 14 hari otomatis dikecualikan.',
                        )}
                    </div>
                </section>

                {/* Attendance Matrix Table */}
                <section className="space-y-4 border-t border-border/80 pt-8">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <h2 className="font-heading text-lg font-semibold text-ink">
                            Matriks Kehadiran Lengkap{' '}
                            <span className="font-normal tabular-nums text-muted-foreground">
                                ({filteredMatrixRows.length})
                            </span>
                        </h2>
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                value={matrixSearch}
                                onChange={(e) => setMatrixSearch(e.target.value)}
                                placeholder="Filter nama"
                                className="h-11 w-full rounded-lg bg-secondary pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus:outline-none sm:h-10 sm:text-sm"
                            />
                        </div>
                    </div>

                    {matrixEvents.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            Belum ada acara dengan data kehadiran pada rentang waktu yang dipilih.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    {table.getHeaderGroups().map((hg) => (
                                        <tr key={hg.id} className="border-b border-border">
                                            {hg.headers.map((header, idx) => (
                                                <th
                                                    key={header.id}
                                                    className={`px-3 py-3 text-xs font-medium whitespace-nowrap text-muted-foreground ${
                                                        idx === 0
                                                            ? 'sticky left-0 z-10 border-r border-border/60 bg-[#FFFBF5]'
                                                            : ''
                                                    }`}
                                                >
                                                    {header.isPlaceholder
                                                        ? null
                                                        : flexRender(
                                                              header.column.columnDef.header,
                                                              header.getContext(),
                                                          )}
                                                </th>
                                            ))}
                                        </tr>
                                    ))}
                                </thead>
                                <tbody className="divide-y divide-border/70">
                                    {table.getRowModel().rows.map((row) => (
                                        <tr key={row.id} className="group hover:bg-secondary/60">
                                            {row.getVisibleCells().map((cell, idx) => (
                                                <td
                                                    key={cell.id}
                                                    className={`px-3 py-3 whitespace-nowrap ${
                                                        idx === 0
                                                            ? 'sticky left-0 z-10 border-r border-border/60 bg-[#FFFBF5] group-hover:bg-[#F7EFE5]'
                                                            : ''
                                                    }`}
                                                >
                                                    {flexRender(
                                                        cell.column.columnDef.cell,
                                                        cell.getContext(),
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
