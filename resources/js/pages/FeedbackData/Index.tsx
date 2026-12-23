import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    ExternalLink,
    HeartHandshake,
    KeyRound,
    Search,
} from 'lucide-react';
import * as React from 'react';

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { type ViewMode, ViewModeToggle } from '@/components/shared/ViewModeToggle';
import { Button } from '@/components/ui/button';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type {
    FeedbackBreakdownItem,
    FeedbackChoiceOption,
    FeedbackItem,
    ReadyFeedbackEvent,
} from '@/types';

interface FeedbackDataProps {
    familyCareName: string;
    readyEvents: ReadyFeedbackEvent[];
    kpis: {
        total_feedbacks: number;
        unreviewed_count: number;
        critique_count: number;
        prayer_care_count: number;
    };
    wordBreakdown: FeedbackBreakdownItem[];
    atmosphereBreakdown: FeedbackBreakdownItem[];
    wordOptions: FeedbackChoiceOption[];
    atmosphereOptions: FeedbackChoiceOption[];
    events: Array<{
        id: string;
        title: string;
        event_date_formatted: string;
        feedbacks_count: number;
    }>;
    feedbacks: FeedbackItem[];
    filters: {
        dimension: 'all' | 'word' | 'atmosphere' | 'critique' | 'prayer';
        event_id: string;
        word_understanding: string;
        atmosphere_feeling: string;
        review_status: string;
        search: string;
    };
}

export default function FeedbackDataIndex({
    familyCareName,
    readyEvents = [],
    kpis,
    wordBreakdown = [],
    atmosphereBreakdown = [],
    wordOptions = [],
    atmosphereOptions = [],
    events = [],
    feedbacks = [],
    filters,
}: FeedbackDataProps): React.ReactElement {
    const [viewMode, setViewMode] = React.useState<ViewMode>('cards');
    const [searchInput, setSearchInput] = React.useState(filters?.search ?? '');
    const [togglingId, setTogglingId] = React.useState<string | null>(null);

    const activeDimension = filters?.dimension ?? 'all';
    const totalCount = Math.max(kpis?.total_feedbacks ?? 0, 1);

    const applyFilters = (overrides: Partial<FeedbackDataProps['filters']>): void => {
        const next = {
            dimension: overrides.dimension ?? activeDimension,
            event_id: overrides.event_id ?? filters?.event_id ?? 'all',
            word_understanding:
                overrides.word_understanding ?? filters?.word_understanding ?? 'all',
            atmosphere_feeling:
                overrides.atmosphere_feeling ?? filters?.atmosphere_feeling ?? 'all',
            review_status: overrides.review_status ?? filters?.review_status ?? 'all',
            search: overrides.search !== undefined ? overrides.search : searchInput,
        };

        router.get(
            route('feedback.data'),
            {
                dimension: next.dimension === 'all' ? undefined : next.dimension,
                event_id: next.event_id === 'all' ? undefined : next.event_id,
                word_understanding:
                    next.word_understanding === 'all' ? undefined : next.word_understanding,
                atmosphere_feeling:
                    next.atmosphere_feeling === 'all' ? undefined : next.atmosphere_feeling,
                review_status: next.review_status === 'all' ? undefined : next.review_status,
                search: next.search.trim() !== '' ? next.search.trim() : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleToggleReview = (id: string): void => {
        setTogglingId(id);
        router.patch(
            route('feedback.toggle-review', id),
            {},
            { preserveScroll: true, onFinish: () => setTogglingId(null) },
        );
    };

    const dimensionTabs: Array<{ key: FeedbackDataProps['filters']['dimension']; label: string }> = [
        { key: 'all', label: 'Semua' },
        { key: 'word', label: 'Firman' },
        { key: 'atmosphere', label: 'Penerimaan' },
        { key: 'critique', label: `Saran & Kritik (${kpis?.critique_count ?? 0})` },
        { key: 'prayer', label: `Prayer & Care (${kpis?.prayer_care_count ?? 0})` },
    ];

    return (
        <AuthenticatedLayout contextLabel={familyCareName}>
            <Head title="Data Feedback" />

            <div className="space-y-8">
                <PageHeader
                    eyebrow={familyCareName}
                    title="Evaluasi & Feedback Anonim"
                    description="Kelola PIN 4-digit acara aktif dan olah masukan anonim anggota secara terpisah per dimensi."
                    actions={<ViewModeToggle value={viewMode} onChange={setViewMode} />}
                />

                {/* Unboxed KPI Strip */}
                <section className="grid grid-cols-2 gap-y-5 border-y border-stone-200/80 py-5 sm:grid-cols-4 sm:divide-x sm:divide-stone-200/80 sm:gap-y-0">
                    <div className="sm:pr-5">
                        <div className="text-xs text-stone-500">Total Masukan</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-stone-900">
                            {kpis?.total_feedbacks ?? 0}
                        </div>
                    </div>
                    <div className="sm:px-5">
                        <div className="text-xs text-stone-500">Belum Dibahas</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-amber-700">
                            {kpis?.unreviewed_count ?? 0}
                        </div>
                    </div>
                    <div className="sm:px-5">
                        <div className="text-xs text-stone-500">Saran &amp; Kritik</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-stone-900">
                            {kpis?.critique_count ?? 0}
                        </div>
                    </div>
                    <div className="sm:pl-5">
                        <div className="text-xs text-stone-500">Prayer &amp; Care</div>
                        <div className="mt-1 font-heading text-2xl font-semibold text-indigo-700">
                            {kpis?.prayer_care_count ?? 0}
                        </div>
                    </div>
                </section>

                {/* Horizontal Distribution Breakdowns */}
                <section className="grid grid-cols-1 gap-8 md:grid-cols-2">
                    <div className="space-y-3">
                        <h2 className="font-heading text-sm font-semibold text-stone-900">
                            Distribusi Pemahaman Firman
                        </h2>
                        <div className="space-y-2.5">
                            {wordBreakdown.map((item) => {
                                const pct = Math.round((item.count / totalCount) * 100);
                                return (
                                    <div key={item.value} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-stone-700">{item.label}</span>
                                            <span className="font-mono text-stone-500">
                                                {item.count} ({pct}%)
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200/70">
                                            <div
                                                className="h-full rounded-full bg-indigo-600 transition-all"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <h2 className="font-heading text-sm font-semibold text-stone-900">
                            Distribusi Suasana &amp; Penerimaan
                        </h2>
                        <div className="space-y-2.5">
                            {atmosphereBreakdown.map((item) => {
                                const pct = Math.round((item.count / totalCount) * 100);
                                return (
                                    <div key={item.value} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-stone-700">{item.label}</span>
                                            <span className="font-mono text-stone-500">
                                                {item.count} ({pct}%)
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200/70">
                                            <div
                                                className="h-full rounded-full bg-emerald-600 transition-all"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Ready for Feedback Section (Before Dimension Tabs & List) */}
                <section className="space-y-3 rounded-lg bg-stone-100/80 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <KeyRound className="h-4 w-4 text-indigo-600" />
                            <h2 className="font-heading text-sm font-semibold text-stone-900">
                                Event Siap Feedback ({readyEvents.length})
                            </h2>
                        </div>
                        <span className="text-xs text-stone-500">
                            Klik acara untuk mengelola PIN &amp; feedback acara tersebut
                        </span>
                    </div>

                    {readyEvents.length === 0 ? (
                        <p className="rounded-md bg-white px-4 py-4 text-xs text-stone-500">
                            Belum ada acara berstatus <strong>Published</strong> yang membuka feedback.
                        </p>
                    ) : (
                        <div className="divide-y divide-stone-200/70 rounded-lg bg-white">
                            {readyEvents.map((ev) => (
                                <div
                                    key={ev.id}
                                    className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <Link
                                        href={ev.feedback_tab_url}
                                        className="group min-w-0 flex-1"
                                    >
                                        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                                            <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                    ev.is_pin_active ? 'bg-emerald-500' : 'bg-amber-500'
                                                }`}
                                            />
                                            <span>{ev.event_type_name}</span>
                                            <span>·</span>
                                            <span className="font-mono">{ev.event_date_formatted}</span>
                                        </div>
                                        <div className="mt-0.5 truncate font-heading text-sm font-semibold text-stone-900 group-hover:text-indigo-700">
                                            {ev.title}
                                        </div>
                                    </Link>

                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="rounded bg-stone-100 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700">
                                            PIN:{' '}
                                            {ev.is_pin_active && ev.feedback_pin
                                                ? ev.feedback_pin
                                                : 'Nonaktif'}
                                        </span>
                                        <span className="font-mono text-xs text-stone-500">
                                            {ev.feedbacks_count} masuk
                                        </span>
                                        {ev.is_pin_active && ev.guest_portal_url && (
                                            <a
                                                href={ev.guest_portal_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5" />
                                                <span>Portal</span>
                                            </a>
                                        )}
                                        <Link
                                            href={ev.feedback_tab_url}
                                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-900"
                                        >
                                            <span>Kelola Feedback</span>
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Dimension Underline Tabs */}
                <div className="space-y-4">
                    <div className="flex items-center gap-5 overflow-x-auto border-b border-stone-200/80 pb-3">
                        {dimensionTabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => applyFilters({ dimension: tab.key })}
                                className={`text-sm whitespace-nowrap transition-colors ${
                                    activeDimension === tab.key
                                        ? 'font-medium text-stone-900 underline decoration-stone-900 decoration-2 underline-offset-[14px]'
                                        : 'text-stone-500 hover:text-stone-800'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Sub-Filter Bar */}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        <div className="md:col-span-3">
                            <select
                                aria-label="Filter acara"
                                value={filters?.event_id ?? 'all'}
                                onChange={(e) => applyFilters({ event_id: e.target.value })}
                                className="h-9 w-full rounded-md bg-stone-100/80 px-3 text-xs text-stone-800"
                            >
                                <option value="all">Semua Acara ({events.length})</option>
                                {events.map((ev) => (
                                    <option key={ev.id} value={ev.id}>
                                        {ev.event_date_formatted} — {ev.title} ({ev.feedbacks_count})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <select
                                aria-label="Filter pemahaman firman"
                                value={filters?.word_understanding ?? 'all'}
                                onChange={(e) =>
                                    applyFilters({ word_understanding: e.target.value })
                                }
                                className="h-9 w-full rounded-md bg-stone-100/80 px-3 text-xs text-stone-800"
                            >
                                <option value="all">Semua Firman</option>
                                {wordOptions.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <select
                                aria-label="Filter penerimaan"
                                value={filters?.atmosphere_feeling ?? 'all'}
                                onChange={(e) =>
                                    applyFilters({ atmosphere_feeling: e.target.value })
                                }
                                className="h-9 w-full rounded-md bg-stone-100/80 px-3 text-xs text-stone-800"
                            >
                                <option value="all">Semua Perasaan</option>
                                {atmosphereOptions.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <select
                                aria-label="Filter status"
                                value={filters?.review_status ?? 'all'}
                                onChange={(e) => applyFilters({ review_status: e.target.value })}
                                className="h-9 w-full rounded-md bg-stone-100/80 px-3 text-xs text-stone-800"
                            >
                                <option value="all">Semua Status</option>
                                <option value="unreviewed">Belum Dibahas</option>
                                <option value="reviewed">Sudah Dievaluasi</option>
                            </select>
                        </div>

                        <div className="md:col-span-3">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyFilters({ search: searchInput });
                                }}
                                className="flex gap-1.5"
                            >
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                                    <input
                                        value={searchInput}
                                        onChange={(e) => setSearchInput(e.target.value)}
                                        placeholder="Cari teks..."
                                        className="h-9 w-full rounded-md bg-stone-100/80 pr-3 pl-8 text-base text-stone-800 placeholder:text-stone-400 focus:outline-none sm:text-sm"
                                    />
                                </div>
                                <Button
                                    type="submit"
                                    variant="ghost"
                                    size="sm"
                                    className="h-9 text-stone-600"
                                >
                                    Cari
                                </Button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Feedback List / Table */}
                {feedbacks.length === 0 ? (
                    <EmptyState
                        title="Tidak ada feedback sesuai filter"
                        description="Bagikan PIN 4-digit dari section Event Siap Feedback di atas agar peserta dapat mengirim masukan anonim."
                    />
                ) : viewMode === 'cards' ? (
                    <div className="divide-y divide-stone-200/70">
                        {feedbacks.map((item) => (
                            <article key={item.id} className="space-y-4 py-5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-medium text-stone-900">
                                            {item.event_title}
                                        </span>
                                        <span>·</span>
                                        <span>{item.event_date}</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                    item.is_reviewed ? 'bg-emerald-500' : 'bg-amber-500'
                                                }`}
                                            />
                                            {item.is_reviewed ? 'Sudah Dievaluasi' : 'Belum Dibahas'}
                                        </span>
                                        <span className="text-stone-400">{item.created_at_human}</span>
                                    </div>
                                </div>

                                {(activeDimension === 'all' || activeDimension === 'word') && (
                                    <div className="space-y-1">
                                        <div className="text-[11px] font-medium tracking-wide text-stone-400 uppercase">
                                            Firman &amp; Pengajaran ·{' '}
                                            <span className="text-stone-800 normal-case">
                                                {item.word_understanding_label}
                                            </span>
                                        </div>
                                        <p className="text-sm leading-relaxed text-stone-800">
                                            {item.word_explanation ?? '-'}
                                        </p>
                                    </div>
                                )}

                                {(activeDimension === 'all' || activeDimension === 'atmosphere') && (
                                    <div className="space-y-1">
                                        <div className="text-[11px] font-medium tracking-wide text-stone-400 uppercase">
                                            Penerimaan ·{' '}
                                            <span className="text-stone-800 normal-case">
                                                {item.atmosphere_feeling_label}
                                            </span>
                                        </div>
                                        <p className="text-sm leading-relaxed text-stone-800">
                                            {item.atmosphere_explanation ?? '-'}
                                        </p>
                                    </div>
                                )}

                                {(activeDimension === 'all' || activeDimension === 'critique') &&
                                    item.suggestion_critique && (
                                        <div className="space-y-1">
                                            <div className="text-[11px] font-medium tracking-wide text-stone-400 uppercase">
                                                Saran &amp; Kritik
                                            </div>
                                            <p className="text-sm leading-relaxed text-stone-800">
                                                {item.suggestion_critique}
                                            </p>
                                        </div>
                                    )}

                                {(activeDimension === 'all' || activeDimension === 'prayer') &&
                                    item.needs_prayer_care && (
                                        <div className="space-y-1.5 rounded-lg bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
                                            <div className="flex items-center gap-1.5 font-medium text-indigo-700">
                                                <HeartHandshake className="h-3.5 w-3.5" />
                                                <span>Permohonan Doa / Prayer &amp; Care</span>
                                            </div>
                                            {item.prayer_request && (
                                                <p className="text-sm leading-relaxed text-indigo-950">
                                                    {item.prayer_request}
                                                </p>
                                            )}
                                            <div className="flex flex-wrap gap-x-4 text-indigo-800/80">
                                                <span>Nama: {item.contact_name || 'Anonim'}</span>
                                                <span>Kontak: {item.contact_info || '-'}</span>
                                            </div>
                                        </div>
                                    )}

                                <button
                                    type="button"
                                    disabled={togglingId === item.id}
                                    onClick={() => handleToggleReview(item.id)}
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
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-stone-200 text-xs font-medium text-stone-400">
                                    <th className="py-3 pr-4 font-medium">Acara</th>
                                    <th className="px-3 py-3 font-medium">Firman</th>
                                    <th className="px-3 py-3 font-medium">Penerimaan</th>
                                    <th className="px-3 py-3 font-medium">Saran / Doa</th>
                                    <th className="px-3 py-3 font-medium">Status</th>
                                    <th className="py-3 pl-3 text-right font-medium">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-200/70">
                                {feedbacks.map((item) => (
                                    <tr key={item.id} className="hover:bg-stone-100/50">
                                        <td className="py-3.5 pr-4 align-top">
                                            <div className="font-medium text-stone-900">
                                                {item.event_title}
                                            </div>
                                            <div className="text-xs text-stone-400">
                                                {item.event_date}
                                            </div>
                                        </td>
                                        <td className="max-w-xs px-3 py-3.5 align-top">
                                            <div className="text-xs font-medium text-stone-800">
                                                {item.word_understanding_label}
                                            </div>
                                            <div className="mt-0.5 line-clamp-2 text-xs text-stone-500">
                                                {item.word_explanation ?? '-'}
                                            </div>
                                        </td>
                                        <td className="max-w-xs px-3 py-3.5 align-top">
                                            <div className="text-xs font-medium text-stone-800">
                                                {item.atmosphere_feeling_label}
                                            </div>
                                            <div className="mt-0.5 line-clamp-2 text-xs text-stone-500">
                                                {item.atmosphere_explanation ?? '-'}
                                            </div>
                                        </td>
                                        <td className="max-w-xs px-3 py-3.5 align-top text-xs text-stone-700">
                                            {item.suggestion_critique && (
                                                <div className="line-clamp-2">
                                                    {item.suggestion_critique}
                                                </div>
                                            )}
                                            {item.needs_prayer_care && (
                                                <div className="mt-1 font-medium text-indigo-700">
                                                    Doa: {item.prayer_request ?? 'Ada permintaan doa'}
                                                </div>
                                            )}
                                            {!item.suggestion_critique && !item.needs_prayer_care && (
                                                <span className="text-stone-400">-</span>
                                            )}
                                        </td>
                                        <td className="px-3 py-3.5 align-top text-xs text-stone-600">
                                            {item.is_reviewed ? 'Dievaluasi' : 'Belum Dibahas'}
                                        </td>
                                        <td className="py-3.5 pl-3 text-right align-top">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={togglingId === item.id}
                                                onClick={() => handleToggleReview(item.id)}
                                                className="text-xs"
                                            >
                                                {item.is_reviewed ? 'Buka Lagi' : 'Evaluasi'}
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
