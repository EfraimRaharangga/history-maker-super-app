import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    BookOpen,
    CheckCircle2,
    Clock,
    ExternalLink,
    Lock,
    MapPin,
    Send,
    Share2,
} from 'lucide-react';
import * as React from 'react';

import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type {
    AttendanceMemberItem,
    AttendanceSummaryCounts,
    EventDetailData,
    EventFeedbackTabPayload,
    EventTypeItem,
} from '@/types';

import { AttendanceTab } from './Partials/AttendanceTab';
import { FeedbackTab } from './Partials/FeedbackTab';
import { ManageEventTab } from './Partials/ManageEventTab';

interface EventShowProps {
    familyCareName: string;
    event: EventDetailData;
    activeTab: 'detail' | 'attendance' | 'feedback' | 'manage';
    canManageEvents: boolean;
    attendanceMembers: AttendanceMemberItem[];
    attendanceSummary: AttendanceSummaryCounts;
    feedbackData: EventFeedbackTabPayload | null;
    eventTypes: EventTypeItem[];
    maxHighlightPhotos: number;
}

export default function EventShow({
    familyCareName,
    event,
    activeTab,
    canManageEvents,
    attendanceMembers = [],
    attendanceSummary,
    feedbackData,
    eventTypes = [],
    maxHighlightPhotos,
}: EventShowProps): React.ReactElement {
    const isDraft = event.status === 'draft';
    const isDone = event.status === 'done' || event.is_locked;
    const [pendingStatusAction, setPendingStatusAction] = React.useState<'published' | 'done' | null>(null);
    const [updatingStatus, setUpdatingStatus] = React.useState(false);

    const confirmStatusTransition = (): void => {
        if (!pendingStatusAction) return;
        setUpdatingStatus(true);
        router.patch(
            route('events.status.update', event.id),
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

    const tabs: Array<{ key: EventShowProps['activeTab']; label: string }> = [
        { key: 'detail', label: 'Detail Acara' },
    ];
    if (canManageEvents) {
        if (!isDraft) {
            tabs.push({ key: 'attendance', label: `Absensi (${attendanceSummary?.present ?? 0})` });
            tabs.push({
                key: 'feedback',
                label: `Feedback (${feedbackData?.summary.total ?? 0})`,
            });
        }
        tabs.push({ key: 'manage', label: 'Kelola Acara' });
    }

    const switchTab = (next: EventShowProps['activeTab']): void => {
        router.get(
            route('events.show', { event: event.id, tab: next }),
            {},
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
        `Shalom! Yuk hadir di *${event.title}* (${familyCareName})\nWaktu: ${event.event_date_formatted}\nLokasi: ${event.location ?? '-'}\nDetail: ${event.share_url}`,
    )}`;

    return (
        <AuthenticatedLayout contextLabel={familyCareName}>
            <Head title={event.title} />

            <div className="space-y-6">
                <Link
                    href={route('events.index')}
                    className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary sm:text-xs"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Kembali ke Daftar Acara</span>
                </Link>

                <header className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                    event.status === 'published'
                                        ? 'bg-emerald-500'
                                        : event.status === 'draft'
                                          ? 'bg-amber-500'
                                          : 'bg-muted-foreground'
                                }`}
                            />
                            <span>{event.status_label}</span>
                            {isDone && (
                                <Lock
                                    className="h-3.5 w-3.5 text-muted-foreground"
                                    aria-label="Terkunci permanen"
                                />
                            )}
                        </span>
                        <span>·</span>
                        <span>{event.event_type_name}</span>
                        {event.family_care_name && (
                            <>
                                <span>·</span>
                                <span>
                                    {event.family_care_name}
                                    {event.wilayah_name ? ` (${event.wilayah_name})` : ''}
                                </span>
                            </>
                        )}
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <h1 className="font-heading text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                            {event.title}
                        </h1>
                        {canManageEvents && isDraft && (
                            <Button
                                type="button"
                                onClick={() => setPendingStatusAction('published')}
                                className="h-11 w-full shrink-0 rounded-lg bg-primary text-primary-foreground hover:bg-[#6534C4] sm:h-10 sm:w-auto"
                            >
                                <Send className="h-4 w-4" aria-hidden="true" />
                                <span>Publish</span>
                            </Button>
                        )}
                        {canManageEvents && event.status === 'published' && (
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
                            {event.event_date_formatted}
                        </span>
                        {event.location && (
                            <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                {event.location}
                            </span>
                        )}
                    </div>
                </header>

                {/* Border-Bottom Scroll Tab Bar */}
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

                {/* Tab Contents */}
                {activeTab === 'detail' && (
                    <div className="space-y-8">
                        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                            {event.poster_url && (
                                <div className="lg:col-span-5">
                                    <img
                                        src={event.poster_url}
                                        alt={event.title}
                                        fetchPriority="high"
                                        className="w-full rounded-xl object-cover"
                                    />
                                </div>
                            )}
                            <div
                                className={
                                    event.poster_url
                                        ? 'space-y-5 lg:col-span-7'
                                        : 'space-y-5 lg:col-span-12'
                                }
                            >
                                {event.description && (
                                    <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
                                        {event.description}
                                    </p>
                                )}

                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        asChild
                                        variant="outline"
                                        size="sm"
                                        className="h-11 rounded-lg bg-card sm:h-9"
                                    >
                                        <a href={whatsappShareUrl} target="_blank" rel="noopener noreferrer">
                                            <Share2 className="h-4 w-4" />
                                            <span>Bagikan ke WhatsApp</span>
                                        </a>
                                    </Button>
                                    {event.gdrive_archive_url && (
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                            className="h-11 rounded-lg bg-card sm:h-9"
                                        >
                                            <a
                                                href={event.gdrive_archive_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                <ExternalLink className="h-4 w-4" />
                                                <span>Arsip Google Drive</span>
                                            </a>
                                        </Button>
                                    )}
                                </div>

                                {(event.devotion_title || event.devotion_content) && (
                                    <div className="space-y-2 rounded-xl border border-lavender/50 bg-accent/70 p-4 sm:p-5">
                                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                                            <BookOpen className="h-4 w-4" />
                                            <span>Catatan Firman &amp; Renungan</span>
                                        </div>
                                        {event.devotion_title && (
                                            <h3 className="font-heading text-base font-semibold text-ink">
                                                {event.devotion_title}
                                            </h3>
                                        )}
                                        {event.devotion_verses.length > 0 && (
                                            <p className="font-mono text-xs text-muted-foreground">
                                                {event.devotion_verses.join(' · ')}
                                            </p>
                                        )}
                                        {event.devotion_content && (
                                            <p className="pt-1 text-sm leading-relaxed whitespace-pre-line text-foreground">
                                                {event.devotion_content}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {event.photos.length > 0 && (
                            <section className="space-y-3 border-t border-border/80 pt-6">
                                <h3 className="font-heading text-base font-semibold text-ink">
                                    Galeri Highlight
                                </h3>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {event.photos.map((photo) => (
                                        <figure key={photo.id} className="space-y-1">
                                            <img
                                                src={photo.url}
                                                alt={photo.caption ?? event.title}
                                                loading="lazy"
                                                decoding="async"
                                                className="aspect-square w-full rounded-lg object-cover"
                                            />
                                            {photo.caption && (
                                                <figcaption className="text-xs text-muted-foreground">
                                                    {photo.caption}
                                                </figcaption>
                                            )}
                                        </figure>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>
                )}

                {activeTab === 'attendance' && canManageEvents && (
                    <AttendanceTab
                        eventId={event.id}
                        members={attendanceMembers}
                        summary={attendanceSummary}
                        isReadOnly={isDone}
                    />
                )}

                {activeTab === 'feedback' && canManageEvents && feedbackData && (
                    <FeedbackTab
                        eventId={event.id}
                        eventTitle={event.title}
                        feedbackData={feedbackData}
                        isReadOnly={isDone}
                    />
                )}

                {activeTab === 'manage' && canManageEvents && (
                    <ManageEventTab
                        event={event}
                        eventTypes={eventTypes}
                        maxHighlightPhotos={maxHighlightPhotos}
                    />
                )}
            </div>

            <ConfirmDialog
                open={pendingStatusAction === 'published'}
                onOpenChange={(open) => !open && setPendingStatusAction(null)}
                title="Publikasikan Acara Ini?"
                description={`Acara "${event.title}" akan berubah menjadi Published dan terlihat oleh seluruh Member FC. Fitur absensi dan PIN feedback anonim 4-digit akan langsung aktif.`}
                confirmLabel="Ya, Publish"
                processing={updatingStatus}
                onConfirm={confirmStatusTransition}
            />

            <ConfirmDialog
                open={pendingStatusAction === 'done'}
                onOpenChange={(open) => !open && setPendingStatusAction(null)}
                title="Tandai Acara sebagai Done?"
                description={`Setelah berstatus Done, acara "${event.title}", absensi, PIN, dan seluruh dokumentasi akan dikunci permanen sebagai arsip dan tidak dapat diubah kembali.`}
                confirmLabel="Ya, Tandai Done"
                processing={updatingStatus}
                onConfirm={confirmStatusTransition}
            />
        </AuthenticatedLayout>
    );
}
