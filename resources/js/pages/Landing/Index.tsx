import { Head, Link, usePage } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import {
    BookOpenText,
    Calendar,
    Clock,
    Download,
    LogIn,
    MapPin,
    Moon,
    PlusSquare,
    Share,
    Smartphone,
    Sun,
} from 'lucide-react';
import * as React from 'react';

import { HomeBannerCarousel } from '@/components/home/HomeBannerCarousel';
import { VisionMissionContent } from '@/components/shared/VisionMissionContent';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { ABOUT_HISTORY_MAKER, YEARLY_THEME } from '@/data/landing-content';
import { useAppPreferences } from '@/hooks/use-app-preferences';
import { usePwaInstall } from '@/hooks/use-pwa-install';
import { getFcColor } from '@/lib/fc-colors';
import { resolveIsDark } from '@/lib/preferences';
import type { HomeBannerItem, PublicEventItem, SharedData } from '@/types';

interface LandingPageProps {
    banners: HomeBannerItem[];
    publicEvents: PublicEventItem[];
    androidApkUrl: string | null;
}

function PublicEventCover({ event }: { event: PublicEventItem }): React.ReactElement {
    const fcColor = getFcColor(event.color_token);

    let dayLabel = '--';
    let monthLabel = 'FC';
    try {
        const dt = parseISO(event.scheduled_at);
        dayLabel = format(dt, 'dd');
        monthLabel = format(dt, 'MMM yyyy', { locale: idLocale });
    } catch {
        // Fallback labels already set
    }

    if (event.poster_url) {
        return (
            <div className="aspect-16/10 w-full overflow-hidden bg-secondary">
                <img
                    src={event.poster_url}
                    alt={event.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
            </div>
        );
    }

    return (
        <div className="flex aspect-16/10 w-full flex-col justify-between bg-gradient-to-br from-secondary via-accent to-secondary/90 p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${fcColor.dot}`} />
                    <span className="truncate">{event.event_type_name}</span>
                </span>
                <span className="shrink-0 font-mono tabular-nums">{event.family_care_code}</span>
            </div>
            <div>
                <div className="font-heading text-3xl font-semibold tracking-tight tabular-nums text-primary/90">
                    {dayLabel}
                </div>
                <div className="font-heading text-xs font-medium capitalize text-ink">
                    {monthLabel}
                </div>
            </div>
        </div>
    );
}

export default function LandingIndex({
    banners = [],
    publicEvents = [],
    androidApkUrl = null,
}: LandingPageProps): React.ReactElement {
    const page = usePage<SharedData>();
    const appVersion = page.props.appVersion ?? '0.8.0';

    const { preferences, setTheme } = useAppPreferences();
    const [isDark, setIsDark] = React.useState<boolean>(() => resolveIsDark(preferences.theme));

    React.useEffect(() => {
        setIsDark(resolveIsDark(preferences.theme));

        if (
            preferences.theme !== 'system' ||
            typeof window === 'undefined' ||
            !window.matchMedia
        ) {
            return;
        }

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleSystemChange = (): void => {
            setIsDark(mediaQuery.matches);
        };

        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleSystemChange);
            return () => mediaQuery.removeEventListener('change', handleSystemChange);
        }

        return undefined;
    }, [preferences.theme]);

    const handleToggleTheme = (): void => {
        setTheme(isDark ? 'light' : 'dark');
    };

    const { isStandalone, isIosSafari, isAndroid, canNativePrompt, triggerNativeInstall } =
        usePwaInstall();

    const [installDialogOpen, setInstallDialogOpen] = React.useState(false);
    const [selectedEvent, setSelectedEvent] = React.useState<PublicEventItem | null>(null);

    const handleDownloadClick = async (): Promise<void> => {
        if (canNativePrompt && !androidApkUrl) {
            const outcome = await triggerNativeInstall();
            if (outcome === 'unavailable') {
                setInstallDialogOpen(true);
            }
            return;
        }

        setInstallDialogOpen(true);
    };

    const handleModalNativeInstall = async (): Promise<void> => {
        const outcome = await triggerNativeInstall();
        if (outcome === 'accepted') {
            setInstallDialogOpen(false);
        }
    };

    return (
        <div className="flex min-h-dvh flex-col bg-background text-foreground">
            <Head title="History Maker Super App" />

            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-primary-foreground focus:outline-none"
            >
                Lewati ke konten utama
            </a>

            {/* Public Sticky Header */}
            <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur-sm">
                <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
                    <Link
                        href={route('home')}
                        className="flex min-w-0 items-center gap-2.5 text-ink focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                    >
                        <img
                            src="/img/logoHM.png"
                            alt="History Maker"
                            width={28}
                            height={28}
                            className="h-7 w-7 shrink-0 rounded object-contain"
                        />
                        <span className="truncate font-heading text-sm font-semibold text-ink sm:text-base">
                            History Maker Super App
                        </span>
                    </Link>

                    <div className="flex shrink-0 items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={handleToggleTheme}
                            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                            aria-pressed={isDark}
                            title={isDark ? 'Mode terang' : 'Mode gelap'}
                            className="h-11 w-11 rounded-lg border-input bg-card text-ink hover:bg-secondary sm:h-9 sm:w-9"
                        >
                            {isDark ? (
                                <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                            ) : (
                                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            )}
                        </Button>

                        {!isStandalone && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleDownloadClick}
                                className="min-h-11 rounded-lg px-2.5 text-xs sm:min-h-9 sm:px-3"
                                aria-label="Download App"
                            >
                                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="hidden sm:inline">Download App</span>
                            </Button>
                        )}

                        <Button
                            asChild
                            className="min-h-11 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 sm:min-h-9 sm:px-4"
                        >
                            <Link href={route('login')}>
                                <span>Login</span>
                            </Link>
                        </Button>
                    </div>
                </div>
            </header>

            {/* Main 5-Section Editorial Landing Canvas */}
            <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-5xl flex-1 space-y-12 px-4 pt-6 pb-14 focus:outline-none sm:space-y-16 sm:px-6 sm:pt-8 lg:px-8"
            >
                {/* 1. Hero Section (Synced with active HomeBanners or Warm Editorial Fallback) */}
                <section aria-label="Sorotan utama">
                    {banners.length > 0 ? (
                        <HomeBannerCarousel banners={banners} />
                    ) : (
                        <div className="rounded-xl border border-lavender/60 bg-accent p-6 sm:p-10">
                            <p className="text-xs font-medium text-primary">
                                History Maker · Semarang
                            </p>
                            <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-ink sm:text-4xl">
                                History Maker Super App
                            </h1>
                            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-accent-foreground sm:text-base">
                                Ruang digital bersama komunitas pemuda Kristen se-Kota Semarang
                                untuk saling terhubung, bertumbuh dalam Family Care, dan mengikuti
                                setiap perjalanan kegiatan kami.
                            </p>
                            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                                <Button
                                    asChild
                                    className="h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:h-10"
                                >
                                    <Link href={route('login')}>
                                        <LogIn className="h-4 w-4" aria-hidden="true" />
                                        <span>Login ke Aplikasi</span>
                                    </Link>
                                </Button>
                                {!isStandalone && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleDownloadClick}
                                        className="h-11 rounded-lg bg-card px-5 text-sm font-medium sm:h-10"
                                    >
                                        <Download className="h-4 w-4" aria-hidden="true" />
                                        <span>Download App</span>
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}
                </section>

                {/* 2. Apa itu History Maker */}
                <section
                    id="tentang"
                    aria-labelledby="about-heading"
                    className="space-y-4 border-t border-border/80 pt-10"
                >
                    <p className="text-xs font-medium text-primary">
                        {ABOUT_HISTORY_MAKER.eyebrow}
                    </p>
                    <h2
                        id="about-heading"
                        className="font-heading text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
                    >
                        {ABOUT_HISTORY_MAKER.title}
                    </h2>
                    <div className="max-w-3xl space-y-3 text-sm leading-relaxed sm:text-base">
                        <p className="font-medium text-ink">{ABOUT_HISTORY_MAKER.lead}</p>
                        <p className="text-foreground">{ABOUT_HISTORY_MAKER.body}</p>
                    </div>
                </section>

                {/* 3. Visi & Misi History Maker (Reused directly from /visi-misi) */}
                <section
                    id="visi-misi"
                    aria-labelledby="vision-heading"
                    className="space-y-6 border-t border-border/80 pt-10"
                >
                    <div className="space-y-1">
                        <p className="text-xs font-medium text-primary">Arah &amp; Panggilan</p>
                        <h2
                            id="vision-heading"
                            className="font-heading text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
                        >
                            Visi &amp; Misi History Maker
                        </h2>
                    </div>

                    <VisionMissionContent />
                </section>

                {/* 4. Tema Tahun Ini */}
                <section
                    id="tema-tahun-ini"
                    aria-labelledby="theme-heading"
                    className="border-t border-border/80 pt-10"
                >
                    <div className="space-y-5 rounded-xl bg-secondary/85 p-6 sm:p-8">
                        <div className="space-y-2">
                            <p className="text-xs font-medium text-primary">
                                {YEARLY_THEME.eyebrow}
                            </p>
                            <h2
                                id="theme-heading"
                                className="font-heading text-2xl font-semibold tracking-tight text-ink sm:text-4xl"
                            >
                                {YEARLY_THEME.title}
                            </h2>
                            <p className="font-heading text-base font-medium text-foreground sm:text-lg">
                                {YEARLY_THEME.subtitle}
                            </p>
                        </div>

                        <p className="max-w-3xl text-sm leading-relaxed text-foreground sm:text-base">
                            {YEARLY_THEME.description}
                        </p>

                        <blockquote className="space-y-2 border-l-2 border-primary pl-4">
                            <p className="text-sm leading-relaxed italic text-ink sm:text-base">
                                &ldquo;{YEARLY_THEME.verseText}&rdquo;
                            </p>
                            <footer className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5 font-mono font-medium text-primary">
                                    <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
                                    {YEARLY_THEME.verseRef}
                                </span>
                            </footer>
                        </blockquote>

                        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                            {YEARLY_THEME.supportingNote}
                        </p>
                    </div>
                </section>

                {/* 5. Shelf Acara FC Terbaru (Strictly Public & Safe Fields) */}
                <section
                    id="acara-terbaru"
                    aria-labelledby="events-heading"
                    className="space-y-4 border-t border-border/80 pt-10"
                >
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                        <div className="space-y-1">
                            <h2
                                id="events-heading"
                                className="font-heading text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
                            >
                                Acara FC Terbaru
                            </h2>
                            <p className="text-xs text-muted-foreground sm:text-sm">
                                Jadwal dan dokumentasi kegiatan Family Care di Kota Semarang.
                            </p>
                        </div>
                        <Link
                            href={route('login')}
                            className="inline-flex min-h-11 shrink-0 items-center text-xs font-medium text-primary hover:underline sm:min-h-8"
                        >
                            Login untuk lihat semua
                        </Link>
                    </div>

                    {publicEvents.length === 0 ? (
                        <div className="flex min-h-32 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center">
                            <Calendar className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                            <div className="space-y-1">
                                <p className="text-sm font-medium text-ink">
                                    Belum ada acara yang dipublikasikan
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    Masuk ke aplikasi untuk melihat jadwal rayon Anda.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:gap-4 sm:px-0">
                            {publicEvents.map((event) => {
                                const isDone = event.status === 'done';

                                return (
                                    <button
                                        key={event.id}
                                        type="button"
                                        onClick={() => setSelectedEvent(event)}
                                        className="group flex w-[260px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border/80 bg-card text-left transition-colors duration-150 hover:bg-secondary/45 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:w-[280px]"
                                    >
                                        <PublicEventCover event={event} />

                                        <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
                                            <div className="space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                                    <span className="inline-flex items-center gap-1">
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${
                                                                isDone
                                                                    ? 'bg-muted-foreground'
                                                                    : 'bg-emerald-500'
                                                            }`}
                                                        />
                                                        <span>{event.status_label}</span>
                                                    </span>
                                                    <span aria-hidden="true">·</span>
                                                    <span className="truncate">
                                                        {event.family_care_name}
                                                    </span>
                                                </div>

                                                <h3 className="line-clamp-2 font-heading text-sm font-semibold leading-snug text-ink group-hover:text-primary">
                                                    {event.title}
                                                </h3>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs text-muted-foreground">
                                                <span className="inline-flex min-w-0 items-center gap-1 font-mono tabular-nums">
                                                    <Clock
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="truncate">
                                                        {event.event_date_formatted}
                                                    </span>
                                                </span>
                                                {event.wilayah_name && (
                                                    <span className="shrink-0 truncate">
                                                        {event.wilayah_name}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </section>
            </main>

            {/* Public Editorial Footer */}
            <footer className="mt-auto border-t border-border/80 bg-secondary/75">
                <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                    <div className="space-y-0.5">
                        <div className="font-medium text-ink">History Maker Super App</div>
                        <div>Menjadi rumah yang menjangkau generasi</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <Link
                            href={route('feedback.index')}
                            className="inline-flex min-h-10 items-center font-medium text-foreground hover:text-primary hover:underline sm:min-h-8"
                        >
                            Isi Feedback Anonim
                        </Link>
                        <Link
                            href={route('login')}
                            className="inline-flex min-h-10 items-center font-medium text-foreground hover:text-primary hover:underline sm:min-h-8"
                        >
                            Login
                        </Link>
                        <span className="font-mono tabular-nums text-muted-foreground">
                            v{appVersion}
                        </span>
                    </div>
                </div>
            </footer>

            {/* Install App Dialog / Mobile Bottom Sheet */}
            <Dialog open={installDialogOpen} onOpenChange={setInstallDialogOpen}>
                <DialogContent mobileSheet className="sm:max-w-md">
                    <DialogHeader className="text-left">
                        <DialogTitle>Download Aplikasi</DialogTitle>
                        <DialogDescription>
                            Pasang History Maker Super App di layar utama agar lebih cepat dan
                            nyaman diakses.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        {isIosSafari ? (
                            <ol className="space-y-3 rounded-xl bg-secondary/85 p-4 text-sm text-foreground">
                                <li className="flex items-start gap-3">
                                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card text-primary">
                                        <Share className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div>
                                        <p className="font-medium text-ink">
                                            1. Ketuk ikon Share di bar bawah Safari
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Ikon kotak dengan panah menghadap ke atas.
                                        </p>
                                    </div>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card text-primary">
                                        <PlusSquare className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div>
                                        <p className="font-medium text-ink">
                                            2. Pilih Add to Home Screen
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Geser ke bawah bila perlu, lalu ketuk Tambah.
                                        </p>
                                    </div>
                                </li>
                            </ol>
                        ) : (
                            <div className="space-y-3">
                                {canNativePrompt ? (
                                    <Button
                                        type="button"
                                        onClick={handleModalNativeInstall}
                                        className="h-11 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
                                    >
                                        <Smartphone className="h-4 w-4" aria-hidden="true" />
                                        <span>Install Web App</span>
                                    </Button>
                                ) : (
                                    <p className="rounded-xl bg-secondary/85 p-4 text-sm leading-relaxed text-foreground">
                                        Buka menu browser Anda lalu pilih{' '}
                                        <strong className="text-ink">Install app</strong> atau{' '}
                                        <strong className="text-ink">
                                            Tambahkan ke layar utama
                                        </strong>
                                        .
                                    </p>
                                )}

                                {androidApkUrl && (isAndroid || !isIosSafari) && (
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="h-11 w-full rounded-lg bg-card text-sm font-medium"
                                    >
                                        <a
                                            href={androidApkUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <Download className="h-4 w-4" aria-hidden="true" />
                                            <span>Unduh APK Android</span>
                                        </a>
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setInstallDialogOpen(false)}
                            className="h-11 w-full rounded-lg sm:h-10 sm:w-auto"
                        >
                            Tutup
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Public Event Preview Dialog (No Private Details Exposed) */}
            <Dialog
                open={selectedEvent !== null}
                onOpenChange={(open) => !open && setSelectedEvent(null)}
            >
                <DialogContent mobileSheet className="overflow-hidden p-0 sm:max-w-md">
                    {selectedEvent && (
                        <>
                            <PublicEventCover event={selectedEvent} />

                            <div className="space-y-4 p-5 sm:p-6">
                                <DialogHeader className="space-y-2 text-left">
                                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                        <span className="inline-flex items-center gap-1">
                                            <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                    selectedEvent.status === 'done'
                                                        ? 'bg-muted-foreground'
                                                        : 'bg-emerald-500'
                                                }`}
                                            />
                                            <span>{selectedEvent.status_label}</span>
                                        </span>
                                        <span aria-hidden="true">·</span>
                                        <span>{selectedEvent.event_type_name}</span>
                                    </div>
                                    <DialogTitle className="leading-snug">
                                        {selectedEvent.title}
                                    </DialogTitle>
                                    <DialogDescription className="space-y-1 pt-1">
                                        <span className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
                                            <Clock className="h-3.5 w-3.5 shrink-0" />
                                            <span>{selectedEvent.event_date_formatted}</span>
                                        </span>
                                        <span className="flex items-center gap-1.5 text-xs">
                                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                                            <span>
                                                {selectedEvent.family_care_name}
                                                {selectedEvent.wilayah_name
                                                    ? ` · ${selectedEvent.wilayah_name}`
                                                    : ''}
                                            </span>
                                        </span>
                                    </DialogDescription>
                                </DialogHeader>

                                <p className="rounded-lg bg-secondary/85 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                                    Detail lokasi, absensi, dan materi pertemuan hanya dapat diakses
                                    oleh anggota yang telah masuk.
                                </p>

                                <DialogFooter className="pt-0">
                                    <Button
                                        asChild
                                        className="h-11 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:h-10"
                                    >
                                        <Link href={route('login')}>
                                            <LogIn className="h-4 w-4" aria-hidden="true" />
                                            <span>Login untuk Detail Lengkap</span>
                                        </Link>
                                    </Button>
                                </DialogFooter>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
