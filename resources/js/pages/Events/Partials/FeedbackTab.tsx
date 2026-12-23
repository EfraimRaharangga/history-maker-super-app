import { router } from '@inertiajs/react';
import {
    Ban,
    Check,
    CheckCircle2,
    Copy,
    ExternalLink,
    HeartHandshake,
    KeyRound,
    RefreshCw,
} from 'lucide-react';
import * as React from 'react';

import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import type { EventFeedbackTabPayload } from '@/types';

interface FeedbackTabProps {
    eventId: string;
    eventTitle: string;
    feedbackData: EventFeedbackTabPayload;
    isReadOnly?: boolean;
}

export function FeedbackTab({
    eventId,
    eventTitle,
    feedbackData,
    isReadOnly = false,
}: FeedbackTabProps): React.ReactElement {
    const [copied, setCopied] = React.useState(false);
    const [busy, setBusy] = React.useState(false);

    const handleCopyInvite = async (): Promise<void> => {
        if (!feedbackData.feedback_url || !feedbackData.feedback_pin) return;
        const text = [
            `Shalom teman-teman! Terima kasih sudah hadir di *${eventTitle}*.`,
            `Yuk bagikan masukan anonim kalian (< 1 menit) lewat link ini:`,
            feedbackData.feedback_url,
            `PIN Sesi: *${feedbackData.feedback_pin}*`,
        ].join('\n');
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            // Clipboard unavailable
        }
    };

    const handleRegenerate = (): void => {
        if (isReadOnly) return;
        setBusy(true);
        router.post(
            route('events.feedback.regenerate-pin', eventId),
            {},
            { preserveScroll: true, onFinish: () => setBusy(false) },
        );
    };

    const handleExpire = (): void => {
        if (isReadOnly) return;
        setBusy(true);
        router.post(
            route('events.feedback.expire-pin', eventId),
            {},
            { preserveScroll: true, onFinish: () => setBusy(false) },
        );
    };

    return (
        <div className="space-y-8">
            <div className="rounded-lg bg-stone-100/80 p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700">
                        <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Portal Feedback Anonim (PIN 4-Digit · 24 Jam)</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-stone-600">
                        <span
                            className={`h-1.5 w-1.5 rounded-full ${
                                feedbackData.is_pin_active ? 'bg-emerald-500' : 'bg-stone-400'
                            }`}
                        />
                        {feedbackData.is_pin_active ? 'PIN Aktif' : 'Nonaktif / Kedaluwarsa'}
                    </span>
                </div>

                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex h-16 min-w-28 items-center justify-center rounded-lg bg-white px-4 font-mono text-3xl font-bold tracking-[0.25em] text-indigo-700">
                            {feedbackData.feedback_pin ?? '----'}
                        </div>
                        <div className="min-w-0 space-y-1">
                            {feedbackData.feedback_url && (
                                <a
                                    href={feedbackData.feedback_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block truncate font-mono text-xs text-indigo-700 hover:underline"
                                >
                                    {feedbackData.feedback_url}
                                </a>
                            )}
                            <p className="text-xs text-stone-500">
                                {isReadOnly
                                    ? 'Acara berstatus Done dan PIN feedback telah dikunci.'
                                    : feedbackData.is_pin_active && feedbackData.pin_expires_formatted
                                      ? `Berlaku hingga ${feedbackData.pin_expires_formatted}`
                                      : 'Aktifkan PIN untuk membuka pengisian masukan anonim 24 jam ke depan.'}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {!isReadOnly && feedbackData.feedback_url && (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleCopyInvite}
                                    className="bg-white"
                                >
                                    {copied ? (
                                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                                    ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                    )}
                                    <span>{copied ? 'Tersalin' : 'Salin Undangan WA'}</span>
                                </Button>

                                <a href={feedbackData.feedback_url} target="_blank" rel="noreferrer">
                                    <Button type="button" variant="outline" size="sm" className="bg-white">
                                        <ExternalLink className="h-3.5 w-3.5" />
                                        <span>Portal</span>
                                    </Button>
                                </a>
                            </>
                        )}

                        {!isReadOnly && (
                            <>
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={busy}
                                    onClick={handleRegenerate}
                                >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                    <span>
                                        {feedbackData.is_pin_active ? 'PIN Baru' : 'Aktifkan PIN'}
                                    </span>
                                </Button>
                                {feedbackData.is_pin_active && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={busy}
                                        onClick={handleExpire}
                                        className="text-rose-600 hover:bg-rose-50"
                                    >
                                        <Ban className="h-3.5 w-3.5" />
                                        <span>Matikan</span>
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-y-5 border-y border-stone-200/80 py-5 md:grid-cols-4 md:divide-x md:divide-stone-200/80 md:gap-y-0">
                <div className="md:pr-5">
                    <div className="text-xs text-stone-500">Total Masukan</div>
                    <div className="mt-1 font-heading text-2xl font-semibold text-stone-900">
                        {feedbackData.summary.total}
                    </div>
                </div>
                <div className="md:px-5">
                    <div className="text-xs text-stone-500">Belum Dibahas</div>
                    <div className="mt-1 font-heading text-2xl font-semibold text-amber-700">
                        {feedbackData.summary.unreviewed_count}
                    </div>
                </div>
                <div className="md:px-5">
                    <div className="text-xs text-stone-500">Saran &amp; Kritik</div>
                    <div className="mt-1 font-heading text-2xl font-semibold text-stone-900">
                        {feedbackData.summary.critique_count}
                    </div>
                </div>
                <div className="md:pl-5">
                    <div className="text-xs text-stone-500">Prayer &amp; Care</div>
                    <div className="mt-1 font-heading text-2xl font-semibold text-indigo-700">
                        {feedbackData.summary.prayer_care_count}
                    </div>
                </div>
            </div>

            {feedbackData.items.length === 0 ? (
                <EmptyState
                    title="Belum ada masukan anonim"
                    description="Bagikan PIN 4-digit di atas kepada peserta pertemuan agar masukan mereka tercatat di sini."
                />
            ) : (
                <div className="divide-y divide-stone-200/70">
                    {feedbackData.items.map((item) => (
                        <article key={item.id} className="space-y-4 py-5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex flex-wrap items-center gap-2 text-stone-500">
                                    <span className="inline-flex items-center gap-1.5 font-medium text-stone-800">
                                        <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                item.is_reviewed ? 'bg-emerald-500' : 'bg-amber-500'
                                            }`}
                                        />
                                        {item.is_reviewed ? 'Sudah Dievaluasi' : 'Belum Dibahas'}
                                    </span>
                                    <span>·</span>
                                    <span>{item.created_at_human}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <div className="text-[11px] font-medium tracking-wide text-stone-400 uppercase">
                                        Firman &amp; Pengajaran ·{' '}
                                        <span className="text-stone-700 normal-case">
                                            {item.word_understanding_label}
                                        </span>
                                    </div>
                                    <p className="text-sm leading-relaxed text-stone-800">
                                        {item.word_explanation ?? '-'}
                                    </p>
                                </div>

                                <div className="space-y-1">
                                    <div className="text-[11px] font-medium tracking-wide text-stone-400 uppercase">
                                        Penerimaan ·{' '}
                                        <span className="text-stone-700 normal-case">
                                            {item.atmosphere_feeling_label}
                                        </span>
                                    </div>
                                    <p className="text-sm leading-relaxed text-stone-800">
                                        {item.atmosphere_explanation ?? '-'}
                                    </p>
                                </div>
                            </div>

                            {item.suggestion_critique && (
                                <div className="space-y-1 border-t border-stone-200/60 pt-3">
                                    <div className="text-[11px] font-medium tracking-wide text-stone-400 uppercase">
                                        Saran &amp; Kritik
                                    </div>
                                    <p className="text-sm leading-relaxed text-stone-800">
                                        {item.suggestion_critique}
                                    </p>
                                </div>
                            )}

                            {item.needs_prayer_care && (
                                <div className="space-y-1.5 rounded-md bg-indigo-50/70 px-3.5 py-3 text-xs text-indigo-900">
                                    <div className="flex items-center gap-1.5 font-medium text-indigo-700">
                                        <HeartHandshake className="h-3.5 w-3.5" />
                                        <span>Pokok Doa / Prayer &amp; Care</span>
                                    </div>
                                    {item.prayer_request && (
                                        <p className="text-sm leading-relaxed text-indigo-950">
                                            {item.prayer_request}
                                        </p>
                                    )}
                                    {(item.contact_name || item.contact_info) && (
                                        <div className="text-indigo-800/80">
                                            Kontak: {item.contact_name || 'Anonim'}
                                            {item.contact_info ? ` · ${item.contact_info}` : ''}
                                        </div>
                                    )}
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={() =>
                                    router.patch(
                                        route('feedback.toggle-review', item.id),
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
                            >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>
                                    {item.is_reviewed
                                        ? 'Tandai Belum Dibahas'
                                        : 'Tandai Sudah Dievaluasi'}
                                </span>
                            </button>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
