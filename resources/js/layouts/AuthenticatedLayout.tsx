import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Briefcase,
    Building2,
    Calendar,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    ClipboardCheck,
    Compass,
    ExternalLink,
    Home,
    Image as ImageIcon,
    Layers,
    LayoutDashboard,
    LogOut,
    Map,
    MessageSquareText,
    MoreVertical,
    SunMoon,
    UserCircle,
    Users,
} from 'lucide-react';
import * as React from 'react';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import type { SharedData } from '@/types';

interface NavLinkChild {
    key: string;
    label: string;
    description: string;
    href: string;
    matchPrefix: string;
    exactMatch?: boolean;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
    section?: string;
    separatorBefore?: boolean;
}

type NavEntry =
    | {
          kind: 'link';
          key: string;
          label: string;
          shortLabel: string;
          href: string;
          matchPrefix: string;
          exactMatch?: boolean;
          icon: React.ComponentType<{ className?: string }>;
          badgeCount?: number;
      }
    | {
          kind: 'group';
          key: string;
          label: string;
          shortLabel: string;
          description: string;
          icon: React.ComponentType<{ className?: string }>;
          badgeCount?: number;
          children: NavLinkChild[];
      };

interface AuthenticatedLayoutProps {
    children: React.ReactNode;
    contextLabel?: string;
}

export default function AuthenticatedLayout({
    children,
    contextLabel,
}: AuthenticatedLayoutProps): React.ReactElement {
    const page = usePage<SharedData>();
    const user = page.props.auth?.user;
    const unreviewedFeedbackCount = page.props.auth?.unreviewedFeedbackCount ?? 0;
    const appVersion = page.props.appVersion ?? '0.7.1';
    const abilities = user?.abilities;
    const currentUrl = page.url;

    const [activeSheetGroupKey, setActiveSheetGroupKey] = React.useState<string | null>(null);

    const isPrefixActive = (prefix: string, exactMatch?: boolean): boolean => {
        const cleanUrl = currentUrl.split('?')[0];
        if (exactMatch) {
            return cleanUrl === prefix;
        }
        return cleanUrl === prefix || cleanUrl.startsWith(`${prefix}/`);
    };

    const isEntryActive = (entry: NavEntry): boolean => {
        if (entry.kind === 'link') {
            return isPrefixActive(entry.matchPrefix, entry.exactMatch);
        }
        return entry.children.some((child) => isPrefixActive(child.matchPrefix, child.exactMatch));
    };

    const navEntries = React.useMemo<NavEntry[]>(() => {
        const items: NavEntry[] = [];

        // 1. Home (/home — mobile-first shelf layout)
        if (abilities?.can_view_events) {
            items.push({
                kind: 'link',
                key: 'home',
                label: 'Home',
                shortLabel: 'Home',
                href: route('home.index'),
                matchPrefix: '/home',
                icon: Home,
            });

            // Direct Acara link for Member FC (no Meet Internal / Kalender)
            if (
                !abilities?.is_head_depart_fc &&
                !abilities?.is_leader_wilayah_fc &&
                !abilities?.can_manage_fc_ops
            ) {
                items.push({
                    kind: 'link',
                    key: 'events',
                    label: 'Acara',
                    shortLabel: 'Acara',
                    href: route('events.index'),
                    matchPrefix: '/events',
                    icon: Calendar,
                });
            }
        }

        // 2. Dashboard / Rayon (grouped for Head & Leader Wilayah)
        if (abilities?.is_head_depart_fc) {
            items.push({
                kind: 'group',
                key: 'dashboard',
                label: 'Dashboard',
                shortLabel: 'Dashboard',
                description: 'Pilih level dashboard yang ingin dipantau',
                icon: LayoutDashboard,
                children: [
                    {
                        key: 'head',
                        label: 'Head FC',
                        description: 'Ringkasan departemen, wilayah & Top 5',
                        href: route('head.dashboard'),
                        matchPrefix: '/head',
                        exactMatch: true,
                        icon: Building2,
                    },
                    {
                        key: 'wilayah',
                        label: 'Wilayah',
                        description: 'Kelola rayon & analitik per wilayah',
                        href: route('wilayah.dashboard'),
                        matchPrefix: '/wilayah',
                        exactMatch: true,
                        icon: Map,
                    },
                    {
                        key: 'lead',
                        label: 'Rayon',
                        description: 'Ringkasan anggota & kehadiran per rayon',
                        href: route('lead.dashboard'),
                        matchPrefix: '/lead',
                        icon: LayoutDashboard,
                    },
                    {
                        key: 'banners',
                        label: 'Kelola Banner',
                        description: 'Atur banner carousel di halaman Home',
                        href: route('head.banners.index'),
                        matchPrefix: '/head/banners',
                        icon: ImageIcon,
                    },
                ],
            });
        } else if (abilities?.can_view_wilayah_dashboard) {
            items.push({
                kind: 'group',
                key: 'dashboard',
                label: 'Dashboard',
                shortLabel: 'Dashboard',
                description: 'Pilih dashboard Wilayah atau Rayon Anda',
                icon: LayoutDashboard,
                children: [
                    {
                        key: 'wilayah',
                        label: 'Wilayah FC',
                        description: 'Kelola rayon & analitik wilayah Anda',
                        href: route('wilayah.dashboard'),
                        matchPrefix: '/wilayah',
                        exactMatch: true,
                        icon: Map,
                    },
                    {
                        key: 'lead',
                        label: 'Rayon',
                        description: 'Ringkasan anggota & kehadiran per rayon',
                        href: route('lead.dashboard'),
                        matchPrefix: '/lead',
                        icon: LayoutDashboard,
                    },
                ],
            });
        } else if (abilities?.can_view_lead_dashboard) {
            items.push({
                kind: 'link',
                key: 'lead',
                label: 'Rayon',
                shortLabel: 'Rayon',
                href: route('lead.dashboard'),
                matchPrefix: '/lead',
                icon: LayoutDashboard,
            });
        }

        // 3. Layanan (Jadwal & Kegiatan + Evaluasi & Operasional for all Leaders)
        const activityChildren: NavLinkChild[] = [
            {
                key: 'events',
                label: 'Acara FC',
                description: 'Daftar lengkap acara & dokumentasi FC',
                href: route('events.index'),
                matchPrefix: '/events',
                icon: Calendar,
                section: 'Jadwal & Kegiatan',
            },
            {
                key: 'internal-meetings',
                label: 'Meet Internal',
                description: 'Jadwal & notulensi rapat koordinasi leader',
                href: route('internal-meetings.index'),
                matchPrefix: '/internal-meetings',
                icon: Briefcase,
                section: 'Jadwal & Kegiatan',
            },
            {
                key: 'calendar',
                label: 'Kalender',
                description: 'Kalender bulanan acara, rapat & ulang tahun',
                href: route('calendar.index'),
                matchPrefix: '/calendar',
                icon: CalendarDays,
                section: 'Jadwal & Kegiatan',
            },
        ];

        if (abilities?.can_manage_fc_ops && abilities?.can_view_head_feedback) {
            items.push({
                kind: 'group',
                key: 'layanan',
                label: 'Layanan',
                shortLabel: 'Layanan',
                description: 'Jadwal kegiatan, absensi, dan evaluasi feedback',
                icon: Layers,
                badgeCount: unreviewedFeedbackCount > 0 ? unreviewedFeedbackCount : undefined,
                children: [
                    ...activityChildren,
                    {
                        key: 'attendance',
                        label: 'Absensi',
                        description: 'Catat & pantau kehadiran pertemuan rayon',
                        href: route('attendance.index'),
                        matchPrefix: '/attendance',
                        icon: ClipboardCheck,
                        section: 'Evaluasi & Operasional',
                        separatorBefore: true,
                    },
                    {
                        key: 'feedback-rayon',
                        label: 'Feedback Rayon',
                        description: 'Evaluasi masukan rayon Anda',
                        href: route('feedback.data'),
                        matchPrefix: '/feedback-data',
                        icon: MessageSquareText,
                        badgeCount:
                            unreviewedFeedbackCount > 0 ? unreviewedFeedbackCount : undefined,
                        section: 'Evaluasi & Operasional',
                    },
                    {
                        key: 'feedback-dept',
                        label: 'Feedback Dept',
                        description: 'Analitik masukan anonim lintas seluruh rayon',
                        href: route('head.feedback.index'),
                        matchPrefix: '/head/feedback',
                        icon: BarChart3,
                        section: 'Evaluasi & Operasional',
                    },
                ],
            });
        } else if (
            abilities?.can_manage_fc_ops &&
            abilities?.is_leader_wilayah_fc &&
            !abilities?.is_head_depart_fc
        ) {
            items.push({
                kind: 'group',
                key: 'layanan',
                label: 'Layanan',
                shortLabel: 'Layanan',
                description: 'Jadwal kegiatan, absensi, dan evaluasi feedback wilayah',
                icon: Layers,
                badgeCount: unreviewedFeedbackCount > 0 ? unreviewedFeedbackCount : undefined,
                children: [
                    ...activityChildren,
                    {
                        key: 'attendance',
                        label: 'Absensi',
                        description: 'Catat & pantau kehadiran pertemuan rayon',
                        href: route('attendance.index'),
                        matchPrefix: '/attendance',
                        icon: ClipboardCheck,
                        section: 'Evaluasi & Operasional',
                        separatorBefore: true,
                    },
                    {
                        key: 'feedback-rayon',
                        label: 'Feedback Rayon',
                        description: 'Evaluasi masukan rayon Anda',
                        href: route('feedback.data'),
                        matchPrefix: '/feedback-data',
                        icon: MessageSquareText,
                        badgeCount:
                            unreviewedFeedbackCount > 0 ? unreviewedFeedbackCount : undefined,
                        section: 'Evaluasi & Operasional',
                    },
                    {
                        key: 'feedback-wilayah',
                        label: 'Feedback Wilayah',
                        description: 'Analitik masukan anonim rayon di wilayah Anda',
                        href: route('wilayah.feedback'),
                        matchPrefix: '/wilayah/feedback',
                        icon: BarChart3,
                        section: 'Evaluasi & Operasional',
                    },
                ],
            });
        } else if (abilities?.can_manage_fc_ops) {
            items.push({
                kind: 'group',
                key: 'layanan',
                label: 'Layanan',
                shortLabel: 'Layanan',
                description: 'Jadwal kegiatan, absensi, dan evaluasi feedback rayon',
                icon: Layers,
                badgeCount: unreviewedFeedbackCount > 0 ? unreviewedFeedbackCount : undefined,
                children: [
                    ...activityChildren,
                    {
                        key: 'attendance',
                        label: 'Absensi',
                        description: 'Catat & pantau kehadiran pertemuan rayon',
                        href: route('attendance.index'),
                        matchPrefix: '/attendance',
                        icon: ClipboardCheck,
                        section: 'Evaluasi & Operasional',
                        separatorBefore: true,
                    },
                    {
                        key: 'feedback',
                        label: 'Feedback',
                        description: 'Evaluasi masukan rayon Anda',
                        href: route('feedback.data'),
                        matchPrefix: '/feedback-data',
                        icon: MessageSquareText,
                        badgeCount:
                            unreviewedFeedbackCount > 0 ? unreviewedFeedbackCount : undefined,
                        section: 'Evaluasi & Operasional',
                    },
                ],
            });
        } else if (abilities?.can_view_head_feedback) {
            items.push({
                kind: 'group',
                key: 'layanan',
                label: 'Layanan',
                shortLabel: 'Layanan',
                description: 'Jadwal kegiatan dan evaluasi feedback departemen',
                icon: Layers,
                children: [
                    ...activityChildren,
                    {
                        key: 'feedback-dept',
                        label: 'Feedback Dept',
                        description: 'Analitik masukan anonim lintas seluruh rayon',
                        href: route('head.feedback.index'),
                        matchPrefix: '/head/feedback',
                        icon: BarChart3,
                        section: 'Evaluasi & Operasional',
                        separatorBefore: true,
                    },
                ],
            });
        } else if (abilities?.is_leader_wilayah_fc) {
            items.push({
                kind: 'group',
                key: 'layanan',
                label: 'Layanan',
                shortLabel: 'Layanan',
                description: 'Jadwal kegiatan dan evaluasi feedback wilayah',
                icon: Layers,
                children: [
                    ...activityChildren,
                    {
                        key: 'feedback-wilayah',
                        label: 'Feedback Wilayah',
                        description: 'Analitik masukan anonim rayon di wilayah Anda',
                        href: route('wilayah.feedback'),
                        matchPrefix: '/wilayah/feedback',
                        icon: BarChart3,
                        section: 'Evaluasi & Operasional',
                        separatorBefore: true,
                    },
                ],
            });
        }

        // 4. Anggota
        if (abilities?.can_manage_members) {
            items.push({
                kind: 'link',
                key: 'members',
                label: 'Anggota',
                shortLabel: 'Anggota',
                href: route('members.index'),
                matchPrefix: '/members',
                icon: Users,
            });
        }

        // Pure FU Team (no /events): surface Visi & Misi on bottom nav alongside Profil
        if (!abilities?.can_view_events) {
            items.push({
                kind: 'link',
                key: 'vision-mission',
                label: 'Visi Misi',
                shortLabel: 'Visi Misi',
                href: route('vision-mission.show'),
                matchPrefix: '/visi-misi',
                icon: Compass,
            });
        }

        // 5. Profil (always last in mobile bottom nav; hidden in desktop center nav)
        items.push({
            kind: 'link',
            key: 'profile',
            label: 'Profil',
            shortLabel: 'Profil',
            href: route('profile.show'),
            matchPrefix: '/profile',
            icon: UserCircle,
        });

        return items;
    }, [abilities, unreviewedFeedbackCount]);

    const activeSheetGroup = React.useMemo(() => {
        if (!activeSheetGroupKey) return null;
        const found = navEntries.find(
            (entry) => entry.kind === 'group' && entry.key === activeSheetGroupKey,
        );
        return found && found.kind === 'group' ? found : null;
    }, [activeSheetGroupKey, navEntries]);

    const subtitleContext =
        contextLabel ||
        user?.family_care_name ||
        user?.wilayah_name ||
        user?.formatted_roles?.[0]?.label ||
        'Semarang';

    const handleLogout = (): void => {
        router.post(route('logout'));
    };

    const userInitials = React.useMemo(() => {
        if (!user?.name) return 'HM';
        const parts = user.name.trim().split(/\s+/).filter(Boolean);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }, [user?.name]);

    return (
        <div className="flex min-h-dvh flex-col bg-background text-foreground">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-primary-foreground focus:outline-none"
            >
                Lewati ke konten utama
            </a>

            {/* Top Bar — Mobile: Logo + History Maker + 3-dot Menu; Desktop: Full Editorial Nav */}
            <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur-sm">
                <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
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
                        <div className="min-w-0">
                            <div className="truncate font-heading text-sm font-semibold text-ink">
                                History Maker
                            </div>
                            <div className="hidden truncate text-xs leading-tight text-muted-foreground md:block">
                                {subtitleContext}
                            </div>
                        </div>
                    </Link>

                    {/* Desktop Primary Navigation (supports grouped dropdown sub-menus) */}
                    <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
                        {navEntries
                            .filter((entry) => entry.key !== 'profile')
                            .map((entry) => {
                                const active = isEntryActive(entry);

                                if (entry.kind === 'link') {
                                    return (
                                        <Link
                                            key={entry.key}
                                            href={entry.href}
                                            aria-current={active ? 'page' : undefined}
                                            className={`relative inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ${
                                                active
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'text-muted-foreground hover:bg-secondary hover:text-ink'
                                            }`}
                                        >
                                            <entry.icon className="h-4 w-4 shrink-0" />
                                            <span>{entry.label}</span>
                                            {entry.badgeCount && (
                                                <span
                                                    title={`${entry.badgeCount} feedback belum dibahas`}
                                                    className={`ml-0.5 inline-flex h-1.5 w-1.5 rounded-full ${
                                                        active ? 'bg-amber-300' : 'bg-amber-500'
                                                    }`}
                                                />
                                            )}
                                        </Link>
                                    );
                                }

                                return (
                                    <DropdownMenu key={entry.key}>
                                        <DropdownMenuTrigger asChild>
                                            <button
                                                type="button"
                                                className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ${
                                                    active
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'text-muted-foreground hover:bg-secondary hover:text-ink'
                                                }`}
                                            >
                                                <entry.icon className="h-4 w-4 shrink-0" />
                                                <span>{entry.label}</span>
                                                {entry.badgeCount && (
                                                    <span
                                                        title={`${entry.badgeCount} feedback belum dibahas`}
                                                        className={`inline-flex h-1.5 w-1.5 rounded-full ${
                                                            active ? 'bg-amber-300' : 'bg-amber-500'
                                                        }`}
                                                    />
                                                )}
                                                <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                                            </button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                            align="start"
                                            className="w-60 rounded-xl border-border bg-card"
                                        >
                                            {entry.children.map((child) => {
                                                const childActive = isPrefixActive(
                                                    child.matchPrefix,
                                                    child.exactMatch,
                                                );
                                                return (
                                                    <React.Fragment key={child.key}>
                                                        {child.separatorBefore && (
                                                            <DropdownMenuSeparator />
                                                        )}
                                                        <DropdownMenuItem asChild>
                                                            <Link
                                                                href={child.href}
                                                                className={`flex cursor-pointer items-center justify-between gap-2 ${
                                                                    childActive
                                                                        ? 'bg-accent font-medium text-primary'
                                                                        : ''
                                                                }`}
                                                            >
                                                                <span className="flex items-center gap-2">
                                                                    <child.icon className="h-4 w-4 shrink-0" />
                                                                    <span>{child.label}</span>
                                                                </span>
                                                                {child.badgeCount && (
                                                                    <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
                                                                        {child.badgeCount}
                                                                    </span>
                                                                )}
                                                            </Link>
                                                        </DropdownMenuItem>
                                                    </React.Fragment>
                                                );
                                            })}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                );
                            })}
                    </nav>

                    {/* Right Account Dropdown (Desktop) & Three-Dot Menu (Mobile) */}
                    <div className="flex items-center gap-2">
                        {user && (
                            <div className="hidden md:block">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-secondary px-2.5 text-xs text-foreground transition-colors duration-150 hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                                        >
                                            {user.avatar_url ? (
                                                <img
                                                    src={user.avatar_url}
                                                    alt={user.name}
                                                    className="h-6 w-6 shrink-0 rounded-full object-cover"
                                                />
                                            ) : (
                                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent font-heading text-xs font-semibold text-primary">
                                                    {userInitials}
                                                </span>
                                            )}
                                            <div className="max-w-32 truncate font-medium">
                                                {user.name}
                                            </div>
                                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        align="end"
                                        className="w-60 rounded-xl border-border bg-card"
                                    >
                                        <DropdownMenuLabel className="space-y-0.5 font-normal">
                                            <div className="text-sm font-semibold text-ink">
                                                {user.name}
                                            </div>
                                            <div className="font-mono text-xs tabular-nums text-muted-foreground">
                                                {user.member_code}
                                            </div>
                                            <div className="pt-0.5 text-xs text-muted-foreground">
                                                {user.formatted_roles.map((r) => r.label).join(' · ')}
                                            </div>
                                        </DropdownMenuLabel>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem asChild>
                                            <Link href={route('profile.show')} className="cursor-pointer">
                                                <UserCircle className="h-4 w-4 text-muted-foreground" />
                                                <span>Profil &amp; Kata Sandi</span>
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild>
                                            <Link
                                                href={`${route('profile.show')}#pengaturan-tampilan`}
                                                className="cursor-pointer"
                                            >
                                                <SunMoon className="h-4 w-4 text-muted-foreground" />
                                                <span>Pengaturan Tampilan</span>
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild>
                                            <Link
                                                href={route('vision-mission.show')}
                                                className="cursor-pointer"
                                            >
                                                <Compass className="h-4 w-4 text-muted-foreground" />
                                                <span>Visi &amp; Misi</span>
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild>
                                            <a
                                                href={route('feedback.index')}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="cursor-pointer"
                                            >
                                                <ExternalLink className="h-4 w-4 text-muted-foreground" />
                                                <span>Portal Feedback Anonim</span>
                                            </a>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            onClick={handleLogout}
                                            className="cursor-pointer text-rose-700 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950/50 dark:focus:text-rose-300"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            <span>Keluar</span>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        )}

                        {/* Mobile Three-Dot Menu (Profil, Visi & Misi, Keluar) */}
                        {user && (
                            <div className="md:hidden">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            aria-label="Menu lainnya"
                                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                                        >
                                            <MoreVertical className="h-5 w-5" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        align="end"
                                        className="w-52 rounded-xl border-border bg-card"
                                    >
                                        <DropdownMenuItem asChild>
                                            <Link
                                                href={route('profile.show')}
                                                className="min-h-11 cursor-pointer text-sm"
                                            >
                                                <UserCircle className="h-4 w-4 text-muted-foreground" />
                                                <span>Profil</span>
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild>
                                            <Link
                                                href={`${route('profile.show')}#pengaturan-tampilan`}
                                                className="min-h-11 cursor-pointer text-sm"
                                            >
                                                <SunMoon className="h-4 w-4 text-muted-foreground" />
                                                <span>Pengaturan Tampilan</span>
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild>
                                            <Link
                                                href={route('vision-mission.show')}
                                                className="min-h-11 cursor-pointer text-sm"
                                            >
                                                <Compass className="h-4 w-4 text-muted-foreground" />
                                                <span>Visi &amp; Misi</span>
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            onClick={handleLogout}
                                            className="min-h-11 cursor-pointer text-sm text-rose-700 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950/50 dark:focus:text-rose-300"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            <span>Keluar</span>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Content Canvas */}
            <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-10 focus:outline-none sm:px-6 sm:pt-8 lg:px-8"
            >
                {page.props.flash?.status && (
                    <div
                        role="status"
                        className="mb-6 flex items-center gap-2.5 rounded-lg bg-emerald-50/90 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                    >
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span className="font-medium">{page.props.flash.status}</span>
                    </div>
                )}

                {page.props.flash?.error && (
                    <div
                        role="alert"
                        className="mb-6 rounded-lg bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                    >
                        {page.props.flash.error}
                    </div>
                )}

                {children}
            </main>

            {/* Editorial Footer with App Version */}
            <footer className="mt-auto border-t border-border/80 bg-secondary/75 pb-20 md:pb-0">
                <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                    <div className="space-y-0.5">
                        <div className="font-medium text-ink">
                            History Maker Super App
                        </div>
                        <div className="text-xs text-muted-foreground">
                            Menjadi rumah yang menjangkau generasi
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <Link
                            href={route('vision-mission.show')}
                            className="inline-flex min-h-10 items-center hover:text-primary sm:min-h-0"
                        >
                            Visi &amp; Misi
                        </Link>
                        <a
                            href={route('feedback.index')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-10 items-center hover:text-primary sm:min-h-0"
                        >
                            Portal Feedback Anonim
                        </a>
                        <Link
                            href={route('profile.show')}
                            className="inline-flex min-h-10 items-center hover:text-primary sm:min-h-0"
                        >
                            Profil
                        </Link>
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                            v{appVersion}
                        </span>
                    </div>
                </div>
            </footer>

            {/* Mobile-First Bottom Navigation Bar (No "Lainnya" — Grouped Sub-Menus + Profil) */}
            <nav
                aria-label="Navigasi bawah"
                className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border/90 bg-background/95 backdrop-blur-sm md:hidden"
            >
                <div
                    className="mx-auto grid max-w-lg"
                    style={{
                        gridTemplateColumns: `repeat(${navEntries.length}, minmax(0, 1fr))`,
                    }}
                >
                    {navEntries.map((entry) => {
                        const active = isEntryActive(entry);

                        if (entry.kind === 'link') {
                            return (
                                <Link
                                    key={entry.key}
                                    href={entry.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={`relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 pt-2 pb-1 text-xs transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:outline-none ${
                                        active
                                            ? 'font-semibold text-primary'
                                            : 'text-muted-foreground hover:text-ink'
                                    }`}
                                >
                                    <span className="relative">
                                        <entry.icon
                                            className={`h-5 w-5 ${active ? 'text-primary' : 'text-muted-foreground'}`}
                                        />
                                        {entry.badgeCount && (
                                            <span className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-amber-500" />
                                        )}
                                    </span>
                                    <span className="truncate">{entry.shortLabel}</span>
                                </Link>
                            );
                        }

                        return (
                            <button
                                key={entry.key}
                                type="button"
                                onClick={() => setActiveSheetGroupKey(entry.key)}
                                className={`relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 pt-2 pb-1 text-xs transition-colors duration-150 ${
                                    active
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-ink'
                                }`}
                            >
                                <span className="relative">
                                    <entry.icon
                                        className={`h-5 w-5 ${active ? 'text-primary' : 'text-muted-foreground'}`}
                                    />
                                    {entry.badgeCount && (
                                        <span className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-amber-500" />
                                    )}
                                </span>
                                <span className="truncate">{entry.shortLabel}</span>
                            </button>
                        );
                    })}
                </div>
            </nav>

            {/* Mobile Sub-Menu Bottom Sheet */}
            <Sheet
                open={activeSheetGroup !== null}
                onOpenChange={(open) => !open && setActiveSheetGroupKey(null)}
            >
                <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto px-5 pt-5 pb-7">
                    {activeSheetGroup && (
                        <>
                            <SheetHeader className="text-left">
                                <SheetTitle>{activeSheetGroup.label}</SheetTitle>
                                <SheetDescription>{activeSheetGroup.description}</SheetDescription>
                            </SheetHeader>

                            {activeSheetGroup.children.some((c) => Boolean(c.section)) ? (
                                <div className="mt-4 space-y-5">
                                    {activeSheetGroup.children
                                        .reduce<Array<{ title: string; items: NavLinkChild[] }>>(
                                            (acc, child) => {
                                                const title = child.section ?? 'Lainnya';
                                                const existing = acc.find(
                                                    (group) => group.title === title,
                                                );
                                                if (existing) {
                                                    existing.items.push(child);
                                                } else {
                                                    acc.push({ title, items: [child] });
                                                }
                                                return acc;
                                            },
                                            [],
                                        )
                                        .map((group) => (
                                            <div key={group.title}>
                                                <div className="mb-1.5 text-xs font-medium text-muted-foreground">
                                                    {group.title}
                                                </div>
                                                <div className="divide-y divide-border/70 border-y border-border/70">
                                                    {group.items.map((child) => {
                                                        const childActive = isPrefixActive(
                                                            child.matchPrefix,
                                                            child.exactMatch,
                                                        );
                                                        return (
                                                            <Link
                                                                key={child.key}
                                                                href={child.href}
                                                                onClick={() =>
                                                                    setActiveSheetGroupKey(null)
                                                                }
                                                                className={`flex min-h-14 items-center justify-between gap-3 py-3 transition-colors duration-150 ${
                                                                    childActive
                                                                        ? 'text-primary'
                                                                        : 'text-ink'
                                                                }`}
                                                            >
                                                                <div className="flex min-w-0 items-center gap-3.5">
                                                                    <span
                                                                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                                                                            childActive
                                                                                ? 'bg-accent text-primary'
                                                                                : 'bg-secondary text-muted-foreground'
                                                                        }`}
                                                                    >
                                                                        <child.icon className="h-5 w-5" />
                                                                    </span>
                                                                    <div className="min-w-0">
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="truncate text-sm font-semibold">
                                                                                {child.label}
                                                                            </span>
                                                                            {child.badgeCount && (
                                                                                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
                                                                                    {child.badgeCount} baru
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="truncate text-xs text-muted-foreground">
                                                                            {child.description}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                                                            </Link>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            ) : (
                                <div className="mt-4 divide-y divide-border/70 border-y border-border/70">
                                    {activeSheetGroup.children.map((child) => {
                                        const childActive = isPrefixActive(
                                            child.matchPrefix,
                                            child.exactMatch,
                                        );
                                        return (
                                            <Link
                                                key={child.key}
                                                href={child.href}
                                                onClick={() => setActiveSheetGroupKey(null)}
                                                className={`flex min-h-14 items-center justify-between gap-3 py-3 transition-colors duration-150 ${
                                                    childActive ? 'text-primary' : 'text-ink'
                                                }`}
                                            >
                                                <div className="flex min-w-0 items-center gap-3.5">
                                                    <span
                                                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                                                            childActive
                                                                ? 'bg-accent text-primary'
                                                                : 'bg-secondary text-muted-foreground'
                                                        }`}
                                                    >
                                                        <child.icon className="h-5 w-5" />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="truncate text-sm font-semibold">
                                                                {child.label}
                                                            </span>
                                                            {child.badgeCount && (
                                                                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
                                                                    {child.badgeCount} baru
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            {child.description}
                                                        </p>
                                                    </div>
                                                </div>
                                                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    )}
                </SheetContent>
            </Sheet>
        </div>
    );
}
