import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Cake } from 'lucide-react';
import * as React from 'react';

import { EditorialCalendar } from '@/components/calendar/EditorialCalendar';
import { PageHeader } from '@/components/shared/PageHeader';
import { Checkbox } from '@/components/ui/checkbox';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { CalendarEventItem } from '@/types';

interface CalendarIndexProps {
    viewerScope: 'head' | 'wilayah' | 'rayon';
    contextLabel: string;
    calendarMonth: string;
    calendarEvents: CalendarEventItem[];
    canShowBirthdays: boolean;
    showParticipantBirthdays: boolean;
    wilayahOptions: Array<{
        id: string;
        code: string;
        name: string;
        region: string | null;
    }>;
    rayonOptions: Array<{
        id: string;
        wilayah_id: string | null;
        code: string;
        name: string;
        wilayah_name: string | null;
    }>;
    selectedWilayahId: string;
    selectedFamilyCareId: string;
}

export default function CalendarIndex({
    viewerScope,
    contextLabel,
    calendarMonth,
    calendarEvents = [],
    canShowBirthdays,
    showParticipantBirthdays,
    wilayahOptions = [],
    rayonOptions = [],
    selectedWilayahId,
    selectedFamilyCareId,
}: CalendarIndexProps): React.ReactElement {
    const isMultiRayonView =
        selectedFamilyCareId === 'all' && (viewerScope === 'head' || viewerScope === 'wilayah');

    const navigateQuery = (overrides: {
        calendar_month?: string;
        wilayah_id?: string;
        family_care_id?: string;
        show_participant_birthdays?: boolean;
    }): void => {
        const nextWilayahId = overrides.wilayah_id ?? selectedWilayahId;
        const nextRayonId =
            overrides.wilayah_id !== undefined && overrides.family_care_id === undefined
                ? 'all'
                : (overrides.family_care_id ?? selectedFamilyCareId);
        const nextShowPart =
            overrides.show_participant_birthdays !== undefined
                ? overrides.show_participant_birthdays
                : showParticipantBirthdays;

        router.get(
            route('calendar.index'),
            {
                calendar_month: overrides.calendar_month ?? calendarMonth,
                wilayah_id:
                    viewerScope === 'head' && nextWilayahId !== 'all' ? nextWilayahId : undefined,
                family_care_id:
                    (viewerScope === 'head' || viewerScope === 'wilayah') && nextRayonId !== 'all'
                        ? nextRayonId
                        : undefined,
                show_participant_birthdays: nextShowPart && nextRayonId !== 'all' ? '1' : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title="Kalender Bulanan" />

            <div className="space-y-6">
                <Link
                    href={route('events.index')}
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary sm:text-xs"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Kembali ke Home</span>
                </Link>

                <PageHeader
                    eyebrow={contextLabel}
                    title="Kalender Bulanan"
                    description="Pantau jadwal Acara FC, Meet Internal, dan ulang tahun sesuai cakupan peran Anda."
                />

                <EditorialCalendar
                    month={calendarMonth}
                    items={calendarEvents}
                    showFcPrefix={isMultiRayonView}
                    onMonthChange={(nextMonth) => navigateQuery({ calendar_month: nextMonth })}
                    headerExtra={
                        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                            {viewerScope === 'head' && (
                                <select
                                    aria-label="Filter kalender per Wilayah"
                                    value={selectedWilayahId}
                                    onChange={(e) => navigateQuery({ wilayah_id: e.target.value })}
                                    className="h-11 w-full rounded-lg bg-secondary px-3 text-base font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:w-auto sm:text-sm"
                                >
                                    <option value="all">
                                        Semua Wilayah ({wilayahOptions.length})
                                    </option>
                                    {wilayahOptions.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.code} — {w.region ?? w.name}
                                        </option>
                                    ))}
                                </select>
                            )}

                            {(viewerScope === 'head' || viewerScope === 'wilayah') && (
                                <select
                                    aria-label="Filter kalender per Rayon"
                                    value={selectedFamilyCareId}
                                    onChange={(e) =>
                                        navigateQuery({ family_care_id: e.target.value })
                                    }
                                    className="h-11 w-full rounded-lg bg-secondary px-3 text-base font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:w-auto sm:text-sm"
                                >
                                    <option value="all">Semua Rayon ({rayonOptions.length})</option>
                                    {rayonOptions.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.code} — {r.name}
                                        </option>
                                    ))}
                                </select>
                            )}

                            {canShowBirthdays && (
                                <label className="inline-flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg bg-secondary px-3 py-2 text-xs text-foreground sm:min-h-10 sm:w-auto">
                                    <Checkbox
                                        checked={showParticipantBirthdays}
                                        onCheckedChange={(checked) =>
                                            navigateQuery({
                                                show_participant_birthdays: Boolean(checked),
                                            })
                                        }
                                    />
                                    <Cake className="h-4 w-4 shrink-0 text-amber-600" />
                                    <span>Tampilkan ulang tahun Participant</span>
                                </label>
                            )}
                        </div>
                    }
                />
            </div>
        </AuthenticatedLayout>
    );
}
