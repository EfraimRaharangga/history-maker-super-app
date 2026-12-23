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
    Cake,
    ChevronLeft,
    ChevronRight,
    Clock,
    MapPin,
    MessageCircle,
    Users,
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
                    <h2 className="font-heading text-lg font-semibold capitalize text-stone-900 sm:text-xl">
                        {format(monthDate, 'MMMM yyyy', { locale: idLocale })}
                    </h2>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={handlePrev}
                            aria-label="Bulan sebelumnya"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-stone-600 hover:bg-stone-100"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={handleToday}
                            className="h-10 rounded-md bg-stone-100/90 px-3 text-xs font-medium text-stone-700 hover:bg-stone-200/70"
                        >
                            Hari Ini
                        </button>
                        <button
                            type="button"
                            onClick={handleNext}
                            aria-label="Bulan berikutnya"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-stone-600 hover:bg-stone-100"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {headerExtra && <div className="flex flex-wrap items-center gap-2">{headerExtra}</div>}
            </div>

            {/* Weekday Header */}
            <div className="overflow-hidden rounded-lg border border-stone-200/80 bg-white">
                <div className="grid grid-cols-7 border-b border-stone-200/80 bg-stone-50/70">
                    {WEEKDAYS.map((day) => (
                        <div
                            key={day}
                            className="py-2 text-center font-mono text-[11px] font-medium text-stone-400"
                        >
                            {day}
                        </div>
                    ))}
                </div>

                {/* Month Grid — Compact Dot Cells on Mobile, Rich Google-Style Cells on Desktop */}
                <div className="grid grid-cols-7 divide-x divide-y divide-stone-200/60">
                    {gridDays.map((day) => {
                        const dateKey = format(day, 'yyyy-MM-dd');
                        const dayItems = itemsByDate.get(dateKey) ?? [];
                        const inCurrentMonth = isSameMonth(day, monthDate);
                        const today = isToday(day);
                        const isSelected = selectedDate === dateKey;

                        return (
                            <div
                                key={dateKey}
                                onClick={() => setSelectedDate(dateKey)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        setSelectedDate(dateKey);
                                    }
                                }}
                                className={`min-h-14 cursor-pointer p-1.5 transition-colors md:min-h-28 md:p-2 ${
                                    !inCurrentMonth ? 'bg-stone-50/50 text-stone-300' : 'bg-white'
                                } ${
                                    isSelected
                                        ? 'ring-2 ring-inset ring-indigo-600/80'
                                        : 'hover:bg-stone-50/80'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span
                                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs ${
                                            today
                                                ? 'bg-stone-900 font-semibold text-white'
                                                : inCurrentMonth
                                                  ? 'text-stone-700'
                                                  : 'text-stone-300'
                                        }`}
                                    >
                                        {format(day, 'd')}
                                    </span>

                                    {dayItems.length > 0 && (
                                        <span className="font-mono text-[10px] text-stone-400 md:hidden">
                                            {dayItems.length}
                                        </span>
                                    )}
                                </div>

                                {/* Mobile Indicators: Compact Color Dots */}
                                {dayItems.length > 0 && (
                                    <div className="mt-1.5 flex flex-wrap gap-1 md:hidden">
                                        {dayItems.slice(0, 4).map((item) =>
                                            item.kind === 'birthday' ? (
                                                <span
                                                    key={item.id}
                                                    className="h-1.5 w-1.5 rounded-full bg-amber-500"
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
                                                    className="flex w-full items-center gap-1 truncate rounded bg-amber-50 px-1.5 py-0.5 text-left text-[11px] font-medium text-amber-900 border-l-2 border-amber-500 hover:bg-amber-100/80"
                                                >
                                                    <Cake className="h-3 w-3 shrink-0 text-amber-600" />
                                                    <span className="truncate">
                                                        {item.title.replace(/^Ulang Tahun:\s*/, '')}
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
                                                className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium transition-opacity hover:opacity-85 ${style.chip}`}
                                            >
                                                {showFcPrefix ? `[${item.family_care_code}] ` : ''}
                                                {item.time_label ? `${item.time_label.slice(0, 5)} ` : ''}
                                                {item.title}
                                            </button>
                                        );
                                    })}
                                    {dayItems.length > 3 && (
                                        <div className="px-1 font-mono text-[10px] font-medium text-stone-400">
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
            <div className="rounded-lg bg-stone-100/70 p-4">
                <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="font-heading text-sm font-semibold text-stone-900">
                        Agenda{' '}
                        {format(parseISO(selectedDate), 'EEEE, d MMMM yyyy', { locale: idLocale })}
                    </h3>
                    <span className="font-mono text-xs text-stone-400">
                        {selectedDayItems.length} item
                    </span>
                </div>

                {selectedDayItems.length === 0 ? (
                    <p className="text-xs text-stone-500">
                        Tidak ada jadwal pertemuan atau ulang tahun pada tanggal ini.
                    </p>
                ) : (
                    <div className="divide-y divide-stone-200/70 rounded-md bg-white">
                        {selectedDayItems.map((item) => {
                            const isBirthday = item.kind === 'birthday';
                            const color = getFcColor(item.color_token);

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setActiveItem(item)}
                                    className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-stone-50"
                                >
                                    <div className="flex min-w-0 items-start gap-2.5">
                                        {isBirthday ? (
                                            <Cake className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                                        ) : (
                                            <span
                                                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${color.dot}`}
                                            />
                                        )}
                                        <div className="min-w-0">
                                            <div className="truncate text-sm font-medium text-stone-900">
                                                {item.title}
                                            </div>
                                            <div className="text-xs text-stone-500">
                                                {isBirthday
                                                    ? `${item.role_label ?? 'Anggota'}${item.age ? ` · Ulang tahun ke-${item.age}` : ''}`
                                                    : `${showFcPrefix ? `${item.family_care_code} · ` : ''}${item.time_label ?? ''}${item.location ? ` · ${item.location}` : ''}`}
                                            </div>
                                        </div>
                                    </div>
                                    <ArrowUpRight className="h-4 w-4 shrink-0 text-stone-400" />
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
                                    <Cake className="h-5 w-5 text-amber-600" />
                                    <span>{activeItem.title}</span>
                                </DialogTitle>
                                <DialogDescription>
                                    {activeItem.family_care_name} · {activeItem.role_label}
                                    {activeItem.age ? ` · Genap ${activeItem.age} tahun` : ''}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 pt-2">
                                <p className="text-sm text-stone-600">
                                    Sapa dan doakan di hari spesialnya agar semakin merasakan hangatnya keluarga History Maker.
                                </p>
                                {activeItem.whatsapp_url ? (
                                    <a
                                        href={activeItem.whatsapp_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="block"
                                    >
                                        <Button
                                            type="button"
                                            className="h-10 w-full bg-stone-900 text-white hover:bg-stone-800"
                                        >
                                            <MessageCircle className="h-4 w-4" />
                                            <span>Ucapkan via WhatsApp</span>
                                        </Button>
                                    </a>
                                ) : (
                                    <p className="text-xs text-stone-400">
                                        Nomor WhatsApp belum dicantumkan di direktori.
                                    </p>
                                )}
                            </div>
                        </>
                    ) : activeItem ? (
                        <>
                            <DialogHeader>
                                <DialogTitle>{activeItem.title}</DialogTitle>
                                <DialogDescription>
                                    {activeItem.family_care_name} · {activeItem.event_type_name} ·{' '}
                                    {activeItem.status_label}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-3 pt-2 text-sm text-stone-700">
                                <div className="flex items-center gap-2 text-xs text-stone-600">
                                    <Clock className="h-4 w-4 text-stone-400" />
                                    <span className="font-mono">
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
                                    <div className="flex items-center gap-2 text-xs text-stone-600">
                                        <MapPin className="h-4 w-4 text-stone-400" />
                                        <span>{activeItem.location}</span>
                                    </div>
                                )}

                                <div className="flex items-center gap-5 border-t border-stone-200/80 pt-3 font-mono text-xs text-stone-600">
                                    <span className="inline-flex items-center gap-1.5">
                                        <Users className="h-3.5 w-3.5 text-stone-400" />
                                        {activeItem.present_count ?? 0} hadir
                                    </span>
                                </div>

                                {activeItem.event_url && (
                                    <div className="pt-2">
                                        <Link href={activeItem.event_url}>
                                            <Button
                                                type="button"
                                                className="h-10 w-full bg-stone-900 text-white hover:bg-stone-800"
                                            >
                                                <span>Buka Detail &amp; Kelola Acara</span>
                                                <ArrowUpRight className="h-4 w-4" />
                                            </Button>
                                        </Link>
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
