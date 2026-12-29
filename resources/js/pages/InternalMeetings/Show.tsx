import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Clock,
    ExternalLink,
    Lock,
    MapPin,
    Search,
    Send,
    Trash2,
    Video,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type {
    AttendanceStatusValue,
    InternalMeetingAttendanceSummary,
    InternalMeetingAttendeeItem,
    InternalMeetingDetailData,
    MeetingModeValue,
} from '@/types';

interface InternalMeetingShowProps {
    meeting: InternalMeetingDetailData;
    activeTab: 'detail' | 'attendance';
    canManage: boolean;
    attendees: InternalMeetingAttendeeItem[];
    attendanceSummary: InternalMeetingAttendanceSummary | null;
    contextLabel: string;
}

function isHttpUrl(value: string | null): boolean {
    if (!value) return false;
    return /^https?:\/\//i.test(value.trim());
}

export default function InternalMeetingShow({
    meeting,
    activeTab,
    canManage,
    attendees = [],
    attendanceSummary,
    contextLabel,
}: InternalMeetingShowProps): React.ReactElement {
    const isDraft = meeting.status === 'draft';
    const isDone = meeting.status === 'done' || meeting.is_locked;
    const [pendingStatusAction, setPendingStatusAction] = React.useState<
        'published' | 'done' | null
    >(null);
    const [updatingStatus, setUpdatingStatus] = React.useState(false);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);
    const [deleting, setDeleting] = React.useState(false);
    const [savingUserId, setSavingUserId] = React.useState<string | null>(null);
    const [searchQuery, setSearchQuery] = React.useState('');

    const form = useForm({
        title: meeting.title,
        meeting_mode: meeting.meeting_mode as MeetingModeValue,
        scheduled_at: meeting.scheduled_at_input,
        location_or_link: meeting.location_or_link ?? '',
        agenda_notes: meeting.agenda_notes ?? '',
    });

    React.useEffect(() => {
        form.setData({
            title: meeting.title,
            meeting_mode: meeting.meeting_mode,
            scheduled_at: meeting.scheduled_at_input,
            location_or_link: meeting.location_or_link ?? '',
            agenda_notes: meeting.agenda_notes ?? '',
        });
    }, [
        meeting.id,
        meeting.title,
        meeting.meeting_mode,
        meeting.scheduled_at_input,
        meeting.location_or_link,
        meeting.agenda_notes,
    ]);

    const switchTab = (next: 'detail' | 'attendance'): void => {
        router.get(
            route('internal-meetings.show', { internalMeeting: meeting.id, tab: next }),
            {},
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const confirmStatusTransition = (): void => {
        if (!pendingStatusAction) return;
        setUpdatingStatus(true);
        router.patch(
            route('internal-meetings.status', meeting.id),
            { status: pendingStatusAction },
            {
                preserveScroll: true,
                onFinish: () => {
                    setUpdatingStatus(false);
                    setPendingStatusAction(null);
                },
            },
        );
    };

    const handleUpdate = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        form.patch(route('internal-meetings.update', meeting.id), {
            preserveScroll: true,
        });
    };

    const handleDelete = (): void => {
        setDeleting(true);
        router.delete(route('internal-meetings.destroy', meeting.id), {
            onFinish: () => {
                setDeleting(false);
                setDeleteConfirmOpen(false);
            },
        });
    };

    const handleAttendance = (userId: string, status: AttendanceStatusValue): void => {
        if (isDone) return;
        setSavingUserId(userId);
        router.post(
            route('internal-meetings.attendance.store', meeting.id),
            { user_id: userId, status },
            {
                preserveScroll: true,
                onFinish: () => setSavingUserId(null),
            },
        );
    };

    const trimmedSearch = searchQuery.trim().toLowerCase();
    const filteredAttendees = React.useMemo(() => {
        if (trimmedSearch === '') return attendees;
        return attendees.filter(
            (item) =>
                item.name.toLowerCase().includes(trimmedSearch) ||
                item.context_label.toLowerCase().includes(trimmedSearch) ||
                item.role_label.toLowerCase().includes(trimmedSearch) ||
                item.member_code.toLowerCase().includes(trimmedSearch),
        );
    }, [attendees, trimmedSearch]);

    const tabs: Array<{ key: 'detail' | 'attendance'; label: string }> = [
        { key: 'detail', label: 'Detail & Notulensi' },
    ];
    if (canManage && !isDraft) {
        tabs.push({
            key: 'attendance',
            label: `Absensi (${attendanceSummary?.present ?? 0}/${attendanceSummary?.total_invited ?? 0})`,
        });
    }

    return (
        <AuthenticatedLayout contextLabel={contextLabel}>
            <Head title={meeting.title} />

            <div className="space-y-6">
                <Link
                    href={route('internal-meetings.index')}
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary sm:text-xs"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Kembali ke Meet Internal</span>
                </Link>

                <header className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                    meeting.status === 'published'
                                        ? 'bg-emerald-500'
                                        : meeting.status === 'draft'
                                          ? 'bg-amber-500'
                                          : 'bg-muted-foreground'
                                }`}
                            />
                            <span>{meeting.status_label}</span>
                            {isDone && (
                                <Lock
                                    className="h-3.5 w-3.5 text-muted-foreground"
                                    aria-label="Terkunci permanen"
                                />
                            )}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Meet Internal</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-ink">{meeting.meeting_mode_label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{meeting.scope_label}</span>
                        {meeting.wilayah_name && (
                            <>
                                <span aria-hidden="true">·</span>
                                <span>{meeting.wilayah_name}</span>
                            </>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <h1 className="font-heading text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                            {meeting.title}
                        </h1>
                        {canManage && isDraft && (
                            <Button
                                type="button"
                                onClick={() => setPendingStatusAction('published')}
                                className="h-11 w-full shrink-0 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:h-10 sm:w-auto"
                            >
                                <Send className="h-4 w-4" aria-hidden="true" />
                                <span>Publish</span>
                            </Button>
                        )}
                        {canManage && meeting.status === 'published' && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setPendingStatusAction('done')}
                                className="h-11 w-full shrink-0 rounded-lg bg-card sm:h-10 sm:w-auto"
                            >
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                <span>Tandai Done</span>
                            </Button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            {meeting.event_date_formatted}
                        </span>
                        {meeting.meeting_mode === 'online' ? (
                            isHttpUrl(meeting.location_or_link) ? (
                                <a
                                    href={meeting.location_or_link ?? '#'}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                                >
                                    <Video className="h-4 w-4 shrink-0" />
                                    <span className="break-all">{meeting.location_or_link}</span>
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                </a>
                            ) : (
                                <span className="inline-flex items-center gap-1.5">
                                    <Video className="h-4 w-4 text-muted-foreground" />
                                    <span>{meeting.location_or_link || 'Pertemuan Online'}</span>
                                </span>
                            )
                        ) : meeting.location_or_link ? (
                            <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <span>{meeting.location_or_link}</span>
                            </span>
                        ) : null}
                    </div>
                </header>

                {canManage ? (
                    <>
                        <div className="no-scrollbar flex items-center gap-6 overflow-x-auto border-b border-border/80">
                            {tabs.map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => switchTab(t.key)}
                                    className={`-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-0.5 text-sm whitespace-nowrap tabular-nums transition-colors duration-150 ${
                                        activeTab === t.key
                                            ? 'border-primary font-medium text-primary'
                                            : 'border-transparent text-muted-foreground hover:text-ink'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        {activeTab === 'detail' && (
                            <form
                                onSubmit={handleUpdate}
                                className="max-w-2xl space-y-5 rounded-xl border border-border/80 bg-card p-5 sm:p-6"
                            >
                                <div className="space-y-1 text-xs text-muted-foreground">
                                    <span className="font-medium text-ink">Sasaran peserta:</span>{' '}
                                    {meeting.scope_description}
                                    {meeting.wilayah_name ? ` (${meeting.wilayah_name})` : ''}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="meeting-title">Judul Rapat</Label>
                                    <Input
                                        id="meeting-title"
                                        required
                                        disabled={isDone}
                                        value={form.data.title}
                                        onChange={(e) => form.setData('title', e.target.value)}
                                        className="text-base sm:text-sm"
                                    />
                                    <InputError message={form.errors.title} />
                                </div>

                                <div className="space-y-2">
                                    <Label>Format Rapat</Label>
                                    <div className="grid grid-cols-2 gap-2.5 sm:max-w-xs">
                                        {(
                                            [
                                                {
                                                    value: 'offline' as const,
                                                    label: 'Offline',
                                                    Icon: MapPin,
                                                },
                                                {
                                                    value: 'online' as const,
                                                    label: 'Online',
                                                    Icon: Video,
                                                },
                                            ] as const
                                        ).map((mode) => {
                                            const isSelected = form.data.meeting_mode === mode.value;
                                            return (
                                                <button
                                                    key={mode.value}
                                                    type="button"
                                                    disabled={isDone}
                                                    aria-pressed={isSelected}
                                                    onClick={() =>
                                                        form.setData('meeting_mode', mode.value)
                                                    }
                                                    className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-10 ${
                                                        isSelected
                                                            ? 'border-primary bg-accent/60 text-primary'
                                                            : 'border-border bg-card text-foreground hover:bg-secondary/60'
                                                    }`}
                                                >
                                                    <mode.Icon className="h-4 w-4 shrink-0" />
                                                    <span>{mode.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <InputError message={form.errors.meeting_mode} />
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="meeting-date">Tanggal &amp; Jam</Label>
                                        <Input
                                            id="meeting-date"
                                            type="datetime-local"
                                            required
                                            disabled={isDone}
                                            value={form.data.scheduled_at}
                                            onChange={(e) =>
                                                form.setData('scheduled_at', e.target.value)
                                            }
                                            className="text-base sm:text-sm"
                                        />
                                        <InputError message={form.errors.scheduled_at} />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="meeting-location">
                                            {form.data.meeting_mode === 'offline'
                                                ? 'Tempat / Lokasi'
                                                : 'Link Meeting (Opsional)'}
                                        </Label>
                                        <Input
                                            id="meeting-location"
                                            disabled={isDone}
                                            value={form.data.location_or_link}
                                            onChange={(e) =>
                                                form.setData('location_or_link', e.target.value)
                                            }
                                            placeholder={
                                                form.data.meeting_mode === 'offline'
                                                    ? 'Contoh: Basecamp History Maker / Ruang Rapat'
                                                    : 'Contoh: https://meet.google.com/... atau https://zoom.us/...'
                                            }
                                            className="text-base sm:text-sm"
                                        />
                                        <InputError message={form.errors.location_or_link} />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="meeting-notes">Agenda / Notulensi</Label>
                                    <textarea
                                        id="meeting-notes"
                                        rows={6}
                                        disabled={isDone}
                                        value={form.data.agenda_notes}
                                        onChange={(e) =>
                                            form.setData('agenda_notes', e.target.value)
                                        }
                                        placeholder="Catat poin agenda, keputusan rapat, atau tindak lanjut di sini..."
                                        className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm"
                                    />
                                    <InputError message={form.errors.agenda_notes} />
                                </div>

                                {!isDone && (
                                    <div className="flex flex-col-reverse gap-3 border-t border-border/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={() => setDeleteConfirmOpen(true)}
                                            className="h-11 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 sm:h-10"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                            <span>Hapus Meet Internal</span>
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={form.processing}
                                            className="h-11 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:h-10"
                                        >
                                            {form.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                        </Button>
                                    </div>
                                )}
                            </form>
                        )}

                        {activeTab === 'attendance' && attendanceSummary && (
                            <div className="space-y-5">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border/80 pb-3 text-xs tabular-nums text-muted-foreground">
                                    <span>
                                        Total Diundang:{' '}
                                        <strong className="font-mono font-semibold text-ink">
                                            {attendanceSummary.total_invited}
                                        </strong>
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                        Hadir:{' '}
                                        <strong className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                            {attendanceSummary.present}
                                        </strong>
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                        Izin:{' '}
                                        <strong className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                                            {attendanceSummary.excused}
                                        </strong>
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                        Alpa:{' '}
                                        <strong className="font-mono font-semibold text-rose-700 dark:text-rose-400">
                                            {attendanceSummary.absent}
                                        </strong>
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                        Belum dicatat:{' '}
                                        <strong className="font-mono font-semibold text-foreground">
                                            {attendanceSummary.unmarked}
                                        </strong>
                                    </span>
                                </div>

                                <div className="relative max-w-md">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Cari nama leader atau wilayah/rayon"
                                        className="h-11 rounded-lg bg-card pl-9 text-base sm:h-10 sm:text-sm"
                                        autoComplete="off"
                                    />
                                </div>

                                {filteredAttendees.length === 0 ? (
                                    <p className="py-8 text-center text-sm text-muted-foreground">
                                        Tidak ada peserta yang cocok dengan pencarian Anda.
                                    </p>
                                ) : (
                                    <div className="divide-y divide-border/70 border-t border-border/80">
                                        {filteredAttendees.map((member) => {
                                            const isBusy = savingUserId === member.user_id;
                                            return (
                                                <div
                                                    key={member.user_id}
                                                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="truncate text-sm font-medium text-ink">
                                                            {member.name}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            <span>{member.role_label}</span>
                                                            <span aria-hidden="true"> · </span>
                                                            <span>{member.context_label}</span>
                                                            {member.checked_in_at_formatted && (
                                                                <span className="font-mono tabular-nums">
                                                                    {' '}
                                                                    · {member.checked_in_at_formatted}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-3 gap-1.5 sm:flex sm:shrink-0">
                                                        {(
                                                            [
                                                                {
                                                                    key: 'present',
                                                                    label: 'Hadir',
                                                                    activeClass:
                                                                        'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700',
                                                                },
                                                                {
                                                                    key: 'excused',
                                                                    label: 'Izin',
                                                                    activeClass:
                                                                        'border-amber-600 bg-amber-600 text-white hover:bg-amber-700',
                                                                },
                                                                {
                                                                    key: 'absent',
                                                                    label: 'Alpa',
                                                                    activeClass:
                                                                        'border-rose-600 bg-rose-600 text-white hover:bg-rose-700',
                                                                },
                                                            ] as const
                                                        ).map((opt) => {
                                                            const active =
                                                                member.status === opt.key;
                                                            return (
                                                                <Button
                                                                    key={opt.key}
                                                                    type="button"
                                                                    size="sm"
                                                                    variant={
                                                                        active
                                                                            ? 'default'
                                                                            : 'outline'
                                                                    }
                                                                    disabled={isDone || isBusy}
                                                                    onClick={() =>
                                                                        handleAttendance(
                                                                            member.user_id,
                                                                            opt.key,
                                                                        )
                                                                    }
                                                                    className={`h-11 rounded-lg px-3 text-xs sm:h-9 ${
                                                                        active
                                                                            ? opt.activeClass
                                                                            : 'bg-card text-foreground hover:bg-secondary'
                                                                    }`}
                                                                >
                                                                    {opt.label}
                                                                </Button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    <section className="max-w-2xl space-y-4 border-t border-border/80 pt-6">
                        <div className="space-y-1 text-xs text-muted-foreground">
                            <span className="font-medium text-ink">Sasaran peserta:</span>{' '}
                            {meeting.scope_description}
                            {meeting.wilayah_name ? ` (${meeting.wilayah_name})` : ''}
                        </div>

                        <div className="space-y-2 rounded-xl border border-border/80 bg-card p-5">
                            <h2 className="font-heading text-base font-semibold text-ink">
                                Agenda &amp; Notulensi
                            </h2>
                            {meeting.agenda_notes ? (
                                <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
                                    {meeting.agenda_notes}
                                </p>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Belum ada agenda atau notulensi yang ditulis untuk rapat ini.
                                </p>
                            )}
                        </div>
                    </section>
                )}
            </div>

            <ConfirmDialog
                open={pendingStatusAction === 'published'}
                onOpenChange={(open) => !open && setPendingStatusAction(null)}
                title="Publikasikan Meet Internal?"
                description={`Rapat "${meeting.title}" akan terlihat oleh peserta leader sesuai sasaran undangan dan fitur absensi akan langsung aktif.`}
                confirmLabel="Ya, Publish"
                processing={updatingStatus}
                onConfirm={confirmStatusTransition}
            />

            <ConfirmDialog
                open={pendingStatusAction === 'done'}
                onOpenChange={(open) => !open && setPendingStatusAction(null)}
                title="Tandai Meet Internal sebagai Done?"
                description={`Setelah berstatus Done, rapat "${meeting.title}", notulensi, dan absensi akan dikunci permanen sebagai arsip dan tidak dapat diubah kembali.`}
                confirmLabel="Ya, Tandai Done"
                processing={updatingStatus}
                onConfirm={confirmStatusTransition}
            />

            <ConfirmDialog
                open={deleteConfirmOpen}
                onOpenChange={setDeleteConfirmOpen}
                title="Hapus Meet Internal?"
                description={`Rapat "${meeting.title}" akan dihapus dari daftar jadwal dan kalender. Tindakan ini tidak memengaruhi data Acara FC.`}
                confirmLabel="Ya, Hapus"
                processing={deleting}
                onConfirm={handleDelete}
            />
        </AuthenticatedLayout>
    );
}
