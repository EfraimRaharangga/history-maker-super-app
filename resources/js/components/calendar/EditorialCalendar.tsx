import { Link } from '@inertiajs/react';
import {
    addMonths,
    eachDayOfInterval,
    endOfMonth,
    endOfWeek,
    format,
    isSameMonth,
    isToday,
    parseISO,
    startOfMonth,
    startOfWeek,
    subMonths,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
    ArrowUpRight,
    Briefcase,
    Cake,
    ChevronLeft,
    ChevronRight,
    Clock,
    MapPin,
    MessageCircle,
    Users,
    Video,
} from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { getFcColor } from '@/lib/fc-colors';
import type { CalendarEventItem } from '@/types';

interface EditorialCalendarProps {
    month: string; // YYYY-MM
    items: CalendarEventItem[];
    onMonthChange: (nextYearMonth: string) => void;
    showFcPrefix?: boolean;
    headerExtra?: React.ReactNode;
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function EditorialCalendar({
    month,
    items = [],
    onMonthChange,
    showFcPrefix = false,
    headerExtra,
}: EditorialCalendarProps): React.ReactElement {
    const monthDate = React.useMemo(() => {
        try {
            return parseISO(`${month}-01`);
        } catch {
            return new Date();
        }
    }, [month]);

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const [selectedDate, setSelectedDate] = React.useState<string>(() =>
        todayStr.startsWith(month) ? todayStr : `${month}-01`,
    );
    const [activeItem, setActiveItem] = React.useState<CalendarEventItem | null>(null);

    React.useEffect(() => {
        if (!selectedDate.startsWith(month)) {
            setSelectedDate(todayStr.startsWith(month) ? todayStr : `${month}-01`);
        }
    }, [month, selectedDate, todayStr]);

    const gridDays = React.useMemo(() => {
        const start = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
        const end = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });
        return eachDayOfInterval({ start, end });
    }, [monthDate]);

    const itemsByDate = React.useMemo(() => {
        const map = new Map<string, CalendarEventItem[]>();
        for (const item of items) {
            const list = map.get(item.date) ?? [];
            list.push(item);
            map.set(item.date, list);
        }
        return map;
    }, [items]);

    const selectedDayItems = itemsByDate.get(selectedDate) ?? [];

    const handlePrev = (): void => onMonthChange(format(subMonths(monthDate, 1), 'yyyy-MM'));
    const handleNext = (): void => onMonthChange(format(addMonths(monthDate, 1), 'yyyy-MM'));
    const handleToday = (): void => {
        const nowMonth = format(new Date(), 'yyyy-MM');
        setSelectedDate(todayStr);
        if (nowMonth !== month) {
            onMonthChange(nowMonth);
        }
    };

    return (
        <div className="space-y-4">
            {/* Calendar Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center justify-between gap-3 sm:justify-start">
                    <h2 className="font-heading text-lg font-semibold capitalize text-ink sm:text-xl">
                        {format(monthDate, 'MMMM yyyy', { locale: idLocale })}
                    </h2>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={handlePrev}
                            aria-label="Bulan sebelumnya"
                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-ink sm:h-10 sm:w-10"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={handleToday}
                            className="h-11 rounded-lg bg-secondary px-3 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-accent/70 sm:h-10"
                        >
                            Hari Ini
                        </button>
                        <button
                            type="button"
                            onClick={handleNext}
                            aria-label="Bulan berikutnya"
                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-ink sm:h-10 sm:w-10"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {headerExtra && (
                    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                        {headerExtra}
                    </div>
                )}
            </div>

            {/* Weekday Header */}
            <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="grid grid-cols-7 border-b border-border bg-secondary/65">
                    {WEEKDAYS.map((day) => (
                        <div
                            key={day}
                            className="py-2 text-center font-mono text-xs font-medium text-muted-foreground"
                        >
                            {day}
                        </div>
                    ))}
                </div>

                {/* Month Grid — Compact Dot Cells on Mobile, Rich Google-Style Cells on Desktop */}
                <div className="grid grid-cols-7 divide-x divide-y divide-border/70">
                    {gridDays.map((day) => {
                        const dateKey = format(day, 'yyyy-MM-dd');
                        const dayItems = itemsByDate.get(dateKey) ?? [];
                        const inCurrentMonth = isSameMonth(day, monthDate);
                        const today = isToday(day);
                        const isSelected = selectedDate === dateKey;

                        return (
                            <div
                                key={dateKey}
                                className={`min-h-14 p-1.5 transition-colors duration-150 md:min-h-28 md:p-2 ${
                                    !inCurrentMonth ? 'bg-background/80 text-muted-foreground/50' : 'bg-card'
                                } ${
                                    isSelected
                                        ? 'bg-accent/35 ring-2 ring-inset ring-primary'
                                        : 'hover:bg-secondary/50'
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => setSelectedDate(dateKey)}
                                    aria-label={`Pilih tanggal ${format(day, 'd MMMM yyyy', { locale: idLocale })}`}
                                    aria-pressed={isSelected}
                                    className="flex w-full items-center justify-between rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <span
                                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs tabular-nums ${
                                            today
                                                ? 'bg-primary font-semibold text-primary-foreground'
                                                : inCurrentMonth
                                                  ? 'text-foreground'
                                                  : 'text-muted-foreground/50'
                                        }`}
                                    >
                                        {format(day, 'd')}
                                    </span>

                                    {dayItems.length > 0 && (
                                        <span className="font-mono text-xs tabular-nums text-muted-foreground md:hidden">
                                            {dayItems.length}
                                        </span>
                                    )}
                                </button>

                                {/* Mobile Indicators: Compact Color Dots */}
                                {dayItems.length > 0 && (
                                    <div className="mt-1.5 flex flex-wrap gap-1 md:hidden">
                                        {dayItems.slice(0, 4).map((item) =>
                                            item.kind === 'birthday' ? (
                                                <span
                                                    key={item.id}
                                                    className="h-1.5 w-1.5 rounded-full bg-amber-500"
                                                />
                                            ) : item.kind === 'internal_meeting' ? (
                                                <span
                                                    key={item.id}
                                                    className="h-1.5 w-1.5 rounded-full bg-ink"
                                                />
                                            ) : (
                                                <span
                                                    key={item.id}
                                                    className={`h-1.5 w-1.5 rounded-full ${getFcColor(item.color_token).dot}`}
                                                />
                                            ),
                                        )}
                                    </div>
                                )}

                                {/* Desktop Chips: Google Calendar Style */}
                                <div className="mt-1.5 hidden space-y-1 md:block">
                                    {dayItems.slice(0, 3).map((item) => {
                                        if (item.kind === 'birthday') {
                                            return (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setActiveItem(item);
                                                    }}
                                                    className="flex w-full items-center gap-1.5 truncate rounded-md border-l-2 border-amber-500 bg-amber-50 px-1.5 py-0.5 text-left text-xs font-medium text-amber-900 hover:bg-amber-100/80 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/60"
                                                >
                                                    <Cake className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                                                    <span className="truncate">
                                                        {item.title.replace(/^Ulang Tahun:\s*/, '')}
                                                    </span>
                                                </button>
                                            );
                                        }

                                        if (item.kind === 'internal_meeting') {
                                            return (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setActiveItem(item);
                                                    }}
                                                    className="flex w-full items-center gap-1.5 truncate rounded-md border-l-2 border-primary bg-accent/80 px-1.5 py-0.5 text-left text-xs font-medium text-ink hover:bg-accent"
                                                >
                                                    <Briefcase className="h-3 w-3 shrink-0 text-primary" />
                                                    <span className="truncate">
                                                        {item.time_label ? `${item.time_label.slice(0, 5)} ` : ''}
                                                        {item.title}
                                                    </span>
                                                </button>
                                            );
                                        }

                                        const style = getFcColor(item.color_token);
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setActiveItem(item);
                                                }}
                                                className={`block w-full truncate rounded-md px-1.5 py-0.5 text-left text-xs font-medium transition-opacity duration-150 hover:opacity-85 ${style.chip}`}
                                            >
                                                {showFcPrefix ? `[${item.family_care_code}] ` : ''}
                                                {item.time_label ? `${item.time_label.slice(0, 5)} ` : ''}
                                                {item.title}
                                            </button>
                                        );
                                    })}
                                    {dayItems.length > 3 && (
                                        <div className="px-1 font-mono text-xs font-medium tabular-nums text-muted-foreground">
                                            +{dayItems.length - 3} lainnya
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Mobile-First Selected Date Agenda Panel (Also helpful on desktop for overflow days) */}
            <div className="rounded-xl bg-secondary/85 p-4">
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-heading text-sm font-semibold text-ink">
                        Agenda{' '}
                        {format(parseISO(selectedDate), 'EEEE, d MMMM yyyy', { locale: idLocale })}
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {selectedDayItems.length} item
                    </span>
                </div>

                {selectedDayItems.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                        Tidak ada jadwal pertemuan atau ulang tahun pada tanggal ini.
                    </p>
                ) : (
                    <div className="divide-y divide-border/70 rounded-lg bg-card">
                        {selectedDayItems.map((item) => {
                            const isBirthday = item.kind === 'birthday';
                            const isInternal = item.kind === 'internal_meeting';
                            const color = getFcColor(item.color_token);

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setActiveItem(item)}
                                    className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-background"
                                >
                                    <div className="flex min-w-0 items-start gap-2.5">
                                        {isBirthday ? (
                                            <Cake className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                                        ) : isInternal ? (
                                            <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                                        ) : (
                                            <span
                                                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${color.dot}`}
                                            />
                                        )}
                                        <div className="min-w-0">
                                            <div className="truncate text-sm font-medium text-ink">
                                                {item.title}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {isBirthday
                                                    ? `${item.role_label ?? 'Anggota'}${item.age ? ` · Ulang tahun ke-${item.age}` : ''}`
                                                    : isInternal
                                                      ? `Meet Internal · ${item.meeting_mode_label ?? 'Offline'} · ${item.scope_label ?? 'Rapat Leader'}${item.time_label ? ` · ${item.time_label}` : ''}${item.location ? ` · ${item.location}` : ''}`
                                                      : `${showFcPrefix ? `${item.family_care_code} · ` : ''}${item.time_label ?? ''}${item.location ? ` · ${item.location}` : ''}`}
                                            </div>
                                        </div>
                                    </div>
                                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Event / Birthday Detail Modal */}
            <Dialog open={activeItem !== null} onOpenChange={(open) => !open && setActiveItem(null)}>
                <DialogContent className="sm:max-w-md">
                    {activeItem && activeItem.kind === 'birthday' ? (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    <Cake className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                                    <span>{activeItem.title}</span>
                                </DialogTitle>
                                <DialogDescription>
                                    {activeItem.family_care_name} · {activeItem.role_label}
                                    {activeItem.age ? ` · Genap ${activeItem.age} tahun` : ''}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 pt-2">
                                <p className="text-sm text-muted-foreground">
                                    Sapa dan doakan di hari spesialnya agar semakin merasakan hangatnya keluarga History Maker.
                                </p>
                                {activeItem.whatsapp_url ? (
                                    <Button
                                        asChild
                                        className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:h-10"
                                    >
                                        <a
                                            href={activeItem.whatsapp_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <MessageCircle className="h-4 w-4" />
                                            <span>Ucapkan via WhatsApp</span>
                                        </a>
                                    </Button>
                                ) : (
                                    <p className="text-xs text-muted-foreground">
                                        Nomor WhatsApp belum dicantumkan di direktori
                                    </p>
                                )}
                            </div>
                        </>
                    ) : activeItem ? (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    {activeItem.kind === 'internal_meeting' && (
                                        <Briefcase className="h-5 w-5 shrink-0 text-primary" />
                                    )}
                                    <span>{activeItem.title}</span>
                                </DialogTitle>
                                <DialogDescription>
                                    {activeItem.kind === 'internal_meeting'
                                        ? `Meet Internal · ${activeItem.meeting_mode_label ?? 'Offline'} · ${activeItem.scope_label ?? 'Rapat Leader'}${activeItem.wilayah_name ? ` (${activeItem.wilayah_name})` : ''} · ${activeItem.status_label}`
                                        : `${activeItem.family_care_name} · ${activeItem.event_type_name} · ${activeItem.status_label}`}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-3 pt-2 text-sm text-foreground">
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                                    <span className="font-mono tabular-nums">
                                        {format(parseISO(activeItem.date), 'EEEE, d MMM yyyy', {
                                            locale: idLocale,
                                        })}{' '}
                                        · {activeItem.time_label}
                                        {activeItem.end_time_label
                                            ? ` – ${activeItem.end_time_label}`
                                            : ''}
                                    </span>
                                </div>
                                {activeItem.location && (
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        {activeItem.meeting_mode === 'online' ? (
                                            <Video className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        ) : (
                                            <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                                        )}
                                        <span className="break-all">{activeItem.location}</span>
                                    </div>
                                )}

                                <div className="flex items-center gap-5 border-t border-border/80 pt-3 font-mono text-xs tabular-nums text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5">
                                        <Users className="h-4 w-4 text-muted-foreground" />
                                        {activeItem.present_count ?? 0} hadir
                                    </span>
                                </div>

                                {activeItem.event_url && (
                                    <div className="pt-2">
                                        <Button
                                            asChild
                                            className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:h-10"
                                        >
                                            <Link href={activeItem.event_url}>
                                                <span>
                                                    {activeItem.kind === 'internal_meeting'
                                                        ? activeItem.can_manage
                                                            ? 'Buka Detail & Kelola Meet'
                                                            : 'Buka Detail Meet'
                                                        : activeItem.can_manage
                                                          ? 'Buka Detail & Kelola Acara'
                                                          : 'Lihat Detail Acara'}
                                                </span>
                                                <ArrowUpRight className="h-4 w-4" />
                                            </Link>
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : null}
                </DialogContent>
            </Dialog>
        </div>
    );
}
