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
        return <span className="font-mono text-xs text-stone-300">-</span>;
    };

    const columns = React.useMemo<LegacyColumnDef<MatrixRow>[]>(() => {
        const baseCols: LegacyColumnDef<MatrixRow>[] = [
            {
                id: 'member',
                header: 'Anggota',
                cell: ({ row }) => (
                    <div className="min-w-36">
                        <div className="font-medium text-stone-900">{row.original.name}</div>
                        <div className="text-xs text-stone-400">{row.original.role_label}</div>
                    </div>
                ),
            },
        ];

        const eventCols: LegacyColumnDef<MatrixRow>[] = matrixEvents.map((ev) => ({
            id: `event-${ev.id}`,
            header: () => (
                <div className="min-w-20 text-center">
                    <div className="font-mono text-[10px] text-stone-400">{ev.date_short}</div>
                    <div className="truncate font-sans text-xs font-medium text-stone-700" title={ev.title}>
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
                <div className="text-right font-mono text-xs font-medium text-stone-700">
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
                <h3 className="font-heading text-base font-semibold text-stone-900">{title}</h3>
                <span className={`text-xs ${showWa ? 'text-amber-700' : 'text-stone-400'}`}>
                    {subtitle}
                </span>
            </div>

            {items.length === 0 ? (
                <p className="border-t border-stone-200/70 py-6 text-sm text-stone-500">{emptyText}</p>
            ) : (
                <div className="divide-y divide-stone-200/70 border-t border-stone-200/70">
                    {items.map((item, idx) => (
                        <div key={item.user_id} className="flex items-center justify-between gap-3 py-3.5">
                            <div className="flex min-w-0 items-baseline gap-3">
                                <span className="w-4 shrink-0 font-mono text-xs text-stone-400">
                                    {idx + 1}.
                                </span>
                                <div className="min-w-0">
                                    <div className="truncate text-sm font-medium text-stone-900">
                                        {item.name}
                                    </div>
                                    <div className="text-xs text-stone-500">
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
                                        className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
                                    >
                                        <MessageCircle className="h-3.5 w-3.5" />
                                        <span>Sapa WA</span>
                                    </a>
                                ) : (
                                    <span className="text-xs text-stone-400">Tanpa WA</span>
                                )
                            ) : (
                                <span className="font-mono text-sm font-medium text-stone-700">
                                    {item.attendance_rate.toFixed(0)}%
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {footerNote && <p className="mt-2 text-xs text-stone-400">{footerNote}</p>}
        </div>
    );

    return (
        <AuthenticatedLayout contextLabel={familyCareName}>
            <Head title="Kelola Absensi" />

            <div className="space-y-10">
                <PageHeader
                    eyebrow={familyCareName}
                    title="Absensi & Radar Gembala"
                    description="Pilih acara aktif untuk mencatat kehadiran secara langsung, pantau tren kehadiran per peran, dan temukan anggota yang perlu disapa."
                />

                {/* NEW SECTION (Before First Chart): Events Ready for Attendance */}
                <section className="space-y-3 rounded-lg bg-stone-100/80 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <ClipboardCheck className="h-4 w-4 text-indigo-600" />
                            <h2 className="font-heading text-sm font-semibold text-stone-900">
                                Event Siap Absen ({readyEvents.length})
                            </h2>
                        </div>
                        <span className="text-xs text-stone-500">
                            Klik acara untuk langsung masuk ke halaman absensi
                        </span>
                    </div>

                    {readyEvents.length === 0 ? (
                        <p className="rounded-md bg-white px-4 py-4 text-xs text-stone-500">
                            Belum ada acara berstatus <strong>Published</strong>. Ubah status acara menjadi Published di menu{' '}
                            <Link href={route('events.index')} className="font-medium text-indigo-700 underline">
                                Acara FC
                            </Link>{' '}
                            untuk membuka absensi.
                        </p>
                    ) : (
                        <div className="divide-y divide-stone-200/70 rounded-lg bg-white">
                            {readyEvents.map((ev) => (
                                <Link
                                    key={ev.id}
                                    href={ev.attendance_url}
                                    className="group flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-stone-50 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 text-xs text-stone-500">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            <span>{ev.event_type_name}</span>
                                            <span>·</span>
                                            <span className="font-mono">{ev.event_date_formatted}</span>
                                        </div>
                                        <div className="mt-0.5 truncate font-heading text-sm font-semibold text-stone-900 group-hover:text-indigo-700">
                                            {ev.title}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-emerald-700">
                                            <Users className="h-3.5 w-3.5" />
                                            {ev.present_count} hadir
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700">
                                            <span>Buka Absen</span>
                                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* Inline Filter Row */}
                <div className="flex flex-wrap items-center gap-3">
                    <select
                        aria-label="Rentang waktu"
                        value={filters?.period ?? '90d'}
                        onChange={(e) => applyFilters({ period: e.target.value })}
                        className="h-9 rounded-md bg-stone-100/80 px-3 text-sm text-stone-800 focus:outline-none"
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
                        className="h-9 rounded-md bg-stone-100/80 px-3 text-sm text-stone-800 focus:outline-none"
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
                <section className="grid grid-cols-1 gap-y-5 border-y border-stone-200/80 py-6 sm:grid-cols-3 sm:divide-x sm:divide-stone-200/80 sm:gap-y-0">
                    <div className="sm:pr-6">
                        <div className="text-xs text-stone-500">Total Pertemuan Terlaksana</div>
                        <div className="mt-1 font-heading text-3xl font-semibold text-stone-900">
                            {kpis?.total_events_held ?? 0}
                        </div>
                        <div className="mt-1 text-xs text-stone-400">Selesai / tercatat absensi</div>
                    </div>
                    <div className="sm:px-6">
                        <div className="text-xs text-stone-500">Rata-rata Kehadiran</div>
                        <div className="mt-1 font-heading text-3xl font-semibold text-indigo-700">
                            {(kpis?.average_attendance_rate ?? 0).toFixed(1)}%
                        </div>
                        <div className="mt-1 text-xs text-stone-400">Dihitung sejak tanggal bergabung</div>
                    </div>
                    <div className="sm:pl-6">
                        <div className="text-xs text-stone-500">Rata-rata Participant / Sesi</div>
                        <div className="mt-1 font-heading text-3xl font-semibold text-stone-900">
                            {(kpis?.average_newcomers_per_session ?? 0).toFixed(1)}
                        </div>
                        <div className="mt-1 text-xs text-stone-400">Tamu baru hadir per pertemuan</div>
                    </div>
                </section>

                {/* First Chart: Attendance Stacked Bar by Role */}
                <section className="space-y-4">
                    <div className="flex items-baseline justify-between">
                        <div>
                            <h2 className="font-heading text-base font-semibold text-stone-900">
                                Tren Kehadiran per Peran
                            </h2>
                            <p className="text-xs text-stone-500">
                                Distribusi Leader Rayon FC, Member FC, dan Participant per pertemuan
                            </p>
                        </div>
                        <span className="font-mono text-xs text-stone-400">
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
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                                    <XAxis
                                        dataKey="event_date"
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

                {/* Shepherd Radar */}
                <section className="space-y-6 border-t border-stone-200/80 pt-8">
                    <div>
                        <h2 className="font-heading text-lg font-semibold text-stone-900">
                            Shepherd Radar (Member FC &amp; Participant)
                        </h2>
                        <p className="text-sm text-stone-500">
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
                <section className="space-y-4 border-t border-stone-200/80 pt-8">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <h2 className="font-heading text-lg font-semibold text-stone-900">
                            Matriks Kehadiran Lengkap{' '}
                            <span className="font-normal text-stone-400">
                                ({filteredMatrixRows.length})
                            </span>
                        </h2>
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                            <input
                                value={matrixSearch}
                                onChange={(e) => setMatrixSearch(e.target.value)}
                                placeholder="Filter nama di matriks..."
                                className="h-9 w-full rounded-md bg-stone-100/80 pr-3 pl-8 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none"
                            />
                        </div>
                    </div>

                    {matrixEvents.length === 0 ? (
                        <p className="py-8 text-center text-sm text-stone-500">
                            Belum ada acara dengan data kehadiran pada rentang waktu yang dipilih.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    {table.getHeaderGroups().map((hg) => (
                                        <tr key={hg.id} className="border-b border-stone-200">
                                            {hg.headers.map((header) => (
                                                <th
                                                    key={header.id}
                                                    className="px-3 py-3 text-xs font-medium whitespace-nowrap text-stone-400"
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
                                <tbody className="divide-y divide-stone-200/70">
                                    {table.getRowModel().rows.map((row) => (
                                        <tr key={row.id} className="hover:bg-stone-100/50">
                                            {row.getVisibleCells().map((cell) => (
                                                <td key={cell.id} className="px-3 py-3 whitespace-nowrap">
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
