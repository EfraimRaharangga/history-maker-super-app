import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    BookOpen,
    Clock,
    ExternalLink,
    Lock,
    MapPin,
    Share2,
} from 'lucide-react';
import * as React from 'react';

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
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali ke Daftar Acara</span>
                </Link>

                {isDone && (
                    <div className="flex items-start gap-2.5 rounded-lg bg-stone-100/90 px-4 py-3 text-xs text-stone-700">
                        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-500" />
                        <span>
                            Acara ini berstatus <strong>Done</strong> dan telah terkunci permanen. Seluruh data acara, absensi, PIN, dan dokumentasi hanya dapat dibaca sebagai arsip.
                        </span>
                    </div>
                )}

                <header className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                        <span className="inline-flex items-center gap-1.5">
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                    event.status === 'published'
                                        ? 'bg-emerald-500'
                                        : event.status === 'draft'
                                          ? 'bg-amber-500'
                                          : 'bg-stone-400'
                                }`}
                            />
                            {event.status_label}
                        </span>
                        <span>·</span>
                        <span>{event.event_type_name}</span>
                    </div>
                    <h1 className="font-heading text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
                        {event.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-stone-500">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                            <Clock className="h-3.5 w-3.5 text-stone-400" />
                            {event.event_date_formatted} ({event.duration_minutes} menit)
                        </span>
                        {event.location && (
                            <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 text-stone-400" />
                                {event.location}
                            </span>
                        )}
                    </div>
                </header>

                {/* Underline Tab Bar */}
                <div className="flex items-center gap-5 overflow-x-auto border-b border-stone-200/80 pb-3">
                    {tabs.map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => switchTab(t.key)}
                            className={`text-sm whitespace-nowrap transition-colors ${
                                activeTab === t.key
                                    ? 'font-medium text-stone-900 underline decoration-stone-900 decoration-2 underline-offset-[14px]'
                                    : 'text-stone-500 hover:text-stone-800'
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
                                        className="w-full rounded-lg object-cover"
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
                                    <p className="text-sm leading-relaxed whitespace-pre-line text-stone-700">
                                        {event.description}
                                    </p>
                                )}

                                <div className="flex flex-wrap items-center gap-2">
                                    <a href={whatsappShareUrl} target="_blank" rel="noreferrer">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="bg-white"
                                        >
                                            <Share2 className="h-3.5 w-3.5" />
                                            <span>Bagikan ke WhatsApp</span>
                                        </Button>
                                    </a>
                                    {event.gdrive_archive_url && (
                                        <a
                                            href={event.gdrive_archive_url}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="bg-white"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5" />
                                                <span>Arsip Google Drive</span>
                                            </Button>
                                        </a>
                                    )}
                                </div>

                                {(event.devotion_title || event.devotion_content) && (
                                    <div className="space-y-2 rounded-lg bg-stone-100/80 p-5">
                                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700">
                                            <BookOpen className="h-3.5 w-3.5" />
                                            <span>Catatan Firman &amp; Renungan</span>
                                        </div>
                                        {event.devotion_title && (
                                            <h3 className="font-heading text-base font-semibold text-stone-900">
                                                {event.devotion_title}
                                            </h3>
                                        )}
                                        {event.devotion_verses.length > 0 && (
                                            <p className="font-mono text-xs text-stone-500">
                                                {event.devotion_verses.join(' · ')}
                                            </p>
                                        )}
                                        {event.devotion_content && (
                                            <p className="pt-1 text-sm leading-relaxed whitespace-pre-line text-stone-700">
                                                {event.devotion_content}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {event.photos.length > 0 && (
                            <section className="space-y-3 border-t border-stone-200/80 pt-6">
                                <h3 className="font-heading text-base font-semibold text-stone-900">
                                    Galeri Highlight
                                </h3>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {event.photos.map((photo) => (
                                        <figure key={photo.id} className="space-y-1">
                                            <img
                                                src={photo.url}
                                                alt={photo.caption ?? event.title}
                                                className="aspect-square w-full rounded-lg object-cover"
                                            />
                                            {photo.caption && (
                                                <figcaption className="text-xs text-stone-500">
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
        </AuthenticatedLayout>
    );
}
