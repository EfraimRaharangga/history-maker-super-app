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
            <div className="rounded-xl bg-secondary/85 p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                        <KeyRound className="h-4 w-4 text-primary" />
                        <span>Portal Feedback Anonim</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span
                            className={`h-1.5 w-1.5 rounded-full ${
                                feedbackData.is_pin_active ? 'bg-emerald-500' : 'bg-muted-foreground'
                            }`}
                        />
                        {feedbackData.is_pin_active ? 'PIN Aktif' : 'Nonaktif / Kedaluwarsa'}
                    </span>
                </div>

                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                        <div className="inline-flex h-16 w-fit min-w-32 items-center justify-center rounded-lg border border-lavender/60 bg-card px-4 font-mono text-3xl font-semibold tabular-nums tracking-[0.25em] text-primary">
                            {feedbackData.feedback_pin ?? '----'}
                        </div>
                        <div className="min-w-0 space-y-1">
                            {feedbackData.feedback_url && (
                                <a
                                    href={feedbackData.feedback_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block truncate font-mono text-xs text-primary hover:underline"
                                >
                                    {feedbackData.feedback_url}
                                </a>
                            )}
                            <p className="text-xs text-muted-foreground">
                                {isReadOnly
                                    ? 'Acara berstatus Done dan PIN feedback telah dikunci'
                                    : feedbackData.is_pin_active && feedbackData.pin_expires_formatted
                                      ? `Berlaku hingga ${feedbackData.pin_expires_formatted}`
                                      : 'Aktifkan PIN untuk membuka masukan anonim 24 jam ke depan'}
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
                                    className="rounded-lg bg-card"
                                >
                                    {copied ? (
                                        <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                                    ) : (
                                        <Copy className="h-4 w-4" />
                                    )}
                                    <span>{copied ? 'Tersalin' : 'Salin Undangan WA'}</span>
                                </Button>

                                <Button asChild variant="outline" size="sm" className="rounded-lg bg-card">
                                    <a href={feedbackData.feedback_url} target="_blank" rel="noopener noreferrer">
                                        <ExternalLink className="h-4 w-4" />
                                        <span>Portal</span>
                                    </a>
                                </Button>
                            </>
                        )}

                        {!isReadOnly && (
                            <>
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={busy}
                                    onClick={handleRegenerate}
                                    className="rounded-lg"
                                >
                                    <RefreshCw className="h-4 w-4" />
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
                                        className="rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                                    >
                                        <Ban className="h-4 w-4" />
                                        <span>Matikan</span>
                                    </Button>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-border/80 py-5 md:grid-cols-4 md:gap-x-0 md:gap-y-0 md:divide-x md:divide-border/80">
                <div className="md:pr-5">
                    <div className="text-xs text-muted-foreground">Total Masukan</div>
                    <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-ink">
                        {feedbackData.summary.total}
                    </div>
                </div>
                <div className="md:px-5">
                    <div className="text-xs text-muted-foreground">Belum Dibahas</div>
                    <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                        {feedbackData.summary.unreviewed_count}
                    </div>
                </div>
                <div className="md:px-5">
                    <div className="text-xs text-muted-foreground">Saran &amp; Kritik</div>
                    <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-ink">
                        {feedbackData.summary.critique_count}
                    </div>
                </div>
                <div className="md:pl-5">
                    <div className="text-xs text-muted-foreground">Prayer &amp; Care</div>
                    <div className="mt-1 font-heading text-2xl font-semibold tabular-nums text-primary">
                        {feedbackData.summary.prayer_care_count}
                    </div>
                </div>
            </div>

            {feedbackData.items.length === 0 ? (
                <EmptyState
                    title="Belum ada masukan anonim"
                    description="Bagikan PIN di atas kepada peserta pertemuan agar masukan mereka tercatat di sini."
                />
            ) : (
                <div className="divide-y divide-border/70">
                    {feedbackData.items.map((item) => (
                        <article key={item.id} className="space-y-4 py-5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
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
                                    <div className="text-xs font-medium text-muted-foreground">
                                        Firman &amp; Pengajaran ·{' '}
                                        <span className="text-foreground">
                                            {item.word_understanding_label}
                                        </span>
                                    </div>
                                    <p className="text-sm leading-relaxed text-foreground">
                                        {item.word_explanation ?? '-'}
                                    </p>
                                </div>

                                <div className="space-y-1">
                                    <div className="text-xs font-medium text-muted-foreground">
                                        Penerimaan ·{' '}
                                        <span className="text-foreground">
                                            {item.atmosphere_feeling_label}
                                        </span>
                                    </div>
                                    <p className="text-sm leading-relaxed text-foreground">
                                        {item.atmosphere_explanation ?? '-'}
                                    </p>
                                </div>
                            </div>

                            {item.suggestion_critique && (
                                <div className="space-y-1 border-t border-border/60 pt-3">
                                    <div className="text-xs font-medium text-muted-foreground">
                                        Saran &amp; Kritik
                                    </div>
                                    <p className="text-sm leading-relaxed text-foreground">
                                        {item.suggestion_critique}
                                    </p>
                                </div>
                            )}

                            {item.needs_prayer_care && (
                                <div className="space-y-1.5 rounded-xl border border-lavender/60 bg-accent px-4 py-3 text-xs text-accent-foreground">
                                    <div className="flex items-center gap-1.5 font-medium text-primary">
                                        <HeartHandshake className="h-4 w-4" />
                                        <span>Pokok Doa / Prayer &amp; Care</span>
                                    </div>
                                    {item.prayer_request && (
                                        <p className="text-sm leading-relaxed text-ink">
                                            {item.prayer_request}
                                        </p>
                                    )}
                                    {(item.contact_name || item.contact_info) && (
                                        <div className="text-accent-foreground/80">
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
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 -ml-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-primary"
                            >
                                <CheckCircle2 className="h-4 w-4" />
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
