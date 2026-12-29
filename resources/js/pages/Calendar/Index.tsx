import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Cake } from 'lucide-react';
import * as React from 'react';

import { EditorialCalendar } from '@/components/calendar/EditorialCalendar';
import {
    ActiveFilterChips,
    type FilterChip,
    FilterSheetModal,
    FilterTriggerButton,
} from '@/components/shared/FilterSheetModal';
import { PageHeader } from '@/components/shared/PageHeader';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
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

    const [filterOpen, setFilterOpen] = React.useState(false);
    const [draftWilayah, setDraftWilayah] = React.useState(selectedWilayahId);
    const [draftRayon, setDraftRayon] = React.useState(selectedFamilyCareId);
    const [draftShowBirthdays, setDraftShowBirthdays] = React.useState(showParticipantBirthdays);

    const openFilterSheet = (): void => {
        setDraftWilayah(selectedWilayahId);
        setDraftRayon(selectedFamilyCareId);
        setDraftShowBirthdays(showParticipantBirthdays);
        setFilterOpen(true);
    };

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

    const filterChips = React.useMemo<FilterChip[]>(() => {
        const chips: FilterChip[] = [];
        if (viewerScope === 'head' && selectedWilayahId !== 'all') {
            const w = wilayahOptions.find((item) => item.id === selectedWilayahId);
            chips.push({
                key: 'wilayah_id',
                label: w ? `${w.code} · ${w.region ?? w.name}` : 'Wilayah terpilih',
                onRemove: () => navigateQuery({ wilayah_id: 'all', family_care_id: 'all' }),
            });
        }
        if ((viewerScope === 'head' || viewerScope === 'wilayah') && selectedFamilyCareId !== 'all') {
            const r = rayonOptions.find((item) => item.id === selectedFamilyCareId);
            chips.push({
                key: 'family_care_id',
                label: r ? `${r.code} · ${r.name}` : 'Rayon terpilih',
                onRemove: () =>
                    navigateQuery({ family_care_id: 'all', show_participant_birthdays: false }),
            });
        }
        if (canShowBirthdays && showParticipantBirthdays) {
            chips.push({
                key: 'birthdays',
                label: 'Ulang tahun Participant',
                onRemove: () => navigateQuery({ show_participant_birthdays: false }),
            });
        }
        return chips;
    }, [
        viewerScope,
        selectedWilayahId,
        selectedFamilyCareId,
        wilayahOptions,
        rayonOptions,
        canShowBirthdays,
        showParticipantBirthdays,
    ]);

    const resetFilters = (): void => {
        setFilterOpen(false);
        navigateQuery({
            wilayah_id: 'all',
            family_care_id: 'all',
            show_participant_birthdays: false,
        });
    };

    const showFilterButton =
        viewerScope === 'head' || viewerScope === 'wilayah' || canShowBirthdays;

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title="Kalender Bulanan" />

            <div className="space-y-6">
                <Link
                    href={route('home.index')}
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

                <ActiveFilterChips chips={filterChips} onResetAll={resetFilters} />

                <EditorialCalendar
                    month={calendarMonth}
                    items={calendarEvents}
                    showFcPrefix={isMultiRayonView}
                    onMonthChange={(nextMonth) => navigateQuery({ calendar_month: nextMonth })}
                    headerExtra={
                        showFilterButton ? (
                            <FilterTriggerButton
                                activeCount={filterChips.length}
                                onClick={openFilterSheet}
                                ariaLabel="Buka filter kalender"
                            />
                        ) : undefined
                    }
                />

                {showFilterButton && (
                    <FilterSheetModal
                        open={filterOpen}
                        onOpenChange={setFilterOpen}
                        title="Filter Kalender"
                        description="Saring tampilan kalender berdasarkan cakupan wilayah, rayon, atau ulang tahun."
                        onReset={resetFilters}
                        onApply={() => {
                            setFilterOpen(false);
                            navigateQuery({
                                wilayah_id: draftWilayah,
                                family_care_id: draftRayon,
                                show_participant_birthdays: draftShowBirthdays,
                            });
                        }}
                    >
                        {viewerScope === 'head' && (
                            <div className="space-y-1.5">
                                <Label htmlFor="cal-filter-wilayah">Wilayah FC</Label>
                                <select
                                    id="cal-filter-wilayah"
                                    value={draftWilayah}
                                    onChange={(e) => {
                                        setDraftWilayah(e.target.value);
                                        setDraftRayon('all');
                                    }}
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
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
                            </div>
                        )}

                        {(viewerScope === 'head' || viewerScope === 'wilayah') && (
                            <div className="space-y-1.5">
                                <Label htmlFor="cal-filter-rayon">Rayon FC</Label>
                                <select
                                    id="cal-filter-rayon"
                                    value={draftRayon}
                                    onChange={(e) => setDraftRayon(e.target.value)}
                                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-10 sm:text-sm"
                                >
                                    <option value="all">
                                        Semua Rayon ({rayonOptions.length})
                                    </option>
                                    {rayonOptions
                                        .filter(
                                            (r) =>
                                                viewerScope !== 'head' ||
                                                draftWilayah === 'all' ||
                                                r.wilayah_id === draftWilayah,
                                        )
                                        .map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.code} — {r.name}
                                            </option>
                                        ))}
                                </select>
                            </div>
                        )}

                        {canShowBirthdays && (
                            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg bg-secondary px-3 py-2 text-sm text-foreground">
                                <Checkbox
                                    checked={draftShowBirthdays}
                                    onCheckedChange={(checked) =>
                                        setDraftShowBirthdays(Boolean(checked))
                                    }
                                />
                                <Cake className="h-4 w-4 shrink-0 text-amber-600" />
                                <span>Tampilkan ulang tahun Participant</span>
                            </label>
                        )}
                    </FilterSheetModal>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
