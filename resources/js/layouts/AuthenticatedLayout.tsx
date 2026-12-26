import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Building2,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    ClipboardCheck,
    ExternalLink,
    LayoutDashboard,
    LogOut,
    Map,
    Menu,
    MessageSquareText,
    UserCircle,
    Users,
    X,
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
import type { SharedData } from '@/types';

interface NavItem {
    key: string;
    label: string;
    shortLabel: string;
    href: string;
    matchPrefix: string;
    exactMatch?: boolean;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
}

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
    const appVersion = page.props.appVersion ?? '0.2.0';
    const abilities = user?.abilities;
    const currentUrl = page.url;

    const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

    const navItems = React.useMemo<NavItem[]>(() => {
        const items: NavItem[] = [];

        if (abilities?.is_head_depart_fc) {
            items.push({
                key: 'head',
                label: 'Head FC',
                shortLabel: 'Head',
                href: route('head.dashboard'),
                matchPrefix: '/head',
                exactMatch: true,
                icon: Building2,
            });
        }

        if (abilities?.can_view_head_feedback) {
            items.push({
                key: 'head-feedback',
                label: abilities.can_manage_fc_ops ? 'Feedback Dept' : 'Feedback',
                shortLabel: abilities.can_manage_fc_ops ? 'FB Dept' : 'Feedback',
                href: route('head.feedback.index'),
                matchPrefix: '/head/feedback',
                icon: abilities.can_manage_fc_ops ? BarChart3 : MessageSquareText,
            });
        }

        if (abilities?.can_view_wilayah_dashboard) {
            items.push({
                key: 'wilayah',
                label: abilities.is_head_depart_fc ? 'Wilayah' : 'Wilayah FC',
                shortLabel: 'Wilayah',
                href: route('wilayah.dashboard'),
                matchPrefix: '/wilayah',
                icon: Map,
            });
        }

        if (abilities?.can_view_lead_dashboard) {
            items.push({
                key: 'lead',
                label: abilities.is_leader_rayon_fc ? 'Beranda Rayon' : 'Rayon',
                shortLabel: 'Rayon',
                href: route('lead.dashboard'),
                matchPrefix: '/lead',
                icon: LayoutDashboard,
            });
        }

        if (abilities?.can_view_events) {
            items.push({
                key: 'events',
                label: 'Acara',
                shortLabel: 'Acara',
                href: route('events.index'),
                matchPrefix: '/events',
                icon: CalendarDays,
            });
        }

        if (abilities?.can_manage_fc_ops) {
            items.push({
                key: 'attendance',
                label: 'Absensi',
                shortLabel: 'Absensi',
                href: route('attendance.index'),
                matchPrefix: '/attendance',
                icon: ClipboardCheck,
            });
            items.push({
                key: 'feedback',
                label: 'Feedback',
                shortLabel: 'Feedback',
                href: route('feedback.data'),
                matchPrefix: '/feedback-data',
                icon: MessageSquareText,
                badgeCount: unreviewedFeedbackCount > 0 ? unreviewedFeedbackCount : undefined,
            });
        }

        if (abilities?.can_manage_members) {
            items.push({
                key: 'members',
                label: 'Anggota',
                shortLabel: 'Anggota',
                href: route('members.index'),
                matchPrefix: '/members',
                icon: Users,
            });
        }

        items.push({
            key: 'profile',
            label: 'Profil',
            shortLabel: 'Profil',
            href: route('profile.show'),
            matchPrefix: '/profile',
            icon: UserCircle,
        });

        return items;
    }, [abilities, unreviewedFeedbackCount]);

    const isItemActive = (prefix: string, exactMatch?: boolean): boolean => {
        const cleanUrl = currentUrl.split('?')[0];
        if (exactMatch) {
            return cleanUrl === prefix;
        }
        return cleanUrl === prefix || cleanUrl.startsWith(`${prefix}/`);
    };

    const mobilePrimaryTabs = navItems.slice(0, 4);
    const hasOverflowMenu = navItems.length > 4;

    const subtitleContext =
        contextLabel ||
        user?.family_care_name ||
        user?.wilayah_name ||
        user?.formatted_roles?.[0]?.label ||
        'Semarang';

    const handleLogout = (): void => {
        router.post(route('logout'));
    };

    return (
        <div className="flex min-h-dvh flex-col bg-background text-foreground">
            {/* Top Bar — Role & Scope Context, Subtle Unread Indicator, Account Dropdown */}
            <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur-sm">
                <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                    <Link
                        href={route('home')}
                        className="flex min-w-0 items-center gap-2.5 text-ink"
                    >
                        <img
                            src="/img/logoHM.png"
                            alt="History Maker"
                            className="h-7 w-7 shrink-0 rounded object-contain"
                        />
                        <div className="min-w-0">
                            <div className="truncate font-heading text-sm font-semibold text-ink">
                                History Maker
                            </div>
                            <div className="truncate text-xs leading-tight text-muted-foreground">
                                {subtitleContext}
                            </div>
                        </div>
                    </Link>

                    {/* Desktop Primary Navigation */}
                    <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
                        {navItems
                            .filter((i) => i.key !== 'profile')
                            .map((item) => {
                                const active = isItemActive(item.matchPrefix, item.exactMatch);
                                return (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        className={`relative inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                                            active
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:bg-secondary hover:text-ink'
                                        }`}
                                    >
                                        <item.icon className="h-4 w-4 shrink-0" />
                                        <span>{item.label}</span>
                                        {item.badgeCount && (
                                            <span
                                                title={`${item.badgeCount} feedback belum dibahas`}
                                                className={`ml-0.5 inline-flex h-1.5 w-1.5 rounded-full ${
                                                    active ? 'bg-amber-300' : 'bg-amber-500'
                                                }`}
                                            />
                                        )}
                                    </Link>
                                );
                            })}
                    </nav>

                    {/* Right Account Dropdown (Desktop) & Drawer Button (Mobile) */}
                    <div className="flex items-center gap-2">
                        {user && (
                            <div className="hidden md:block">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-secondary px-3 text-xs text-foreground transition-colors duration-150 hover:bg-[#EFE4D6] focus:outline-none"
                                        >
                                            <div className="max-w-32 truncate font-medium">
                                                {user.name}
                                            </div>
                                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-60 rounded-xl border-border bg-card">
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
                                            <a
                                                href={route('feedback.index')}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="cursor-pointer"
                                            >
                                                <ExternalLink className="h-4 w-4 text-muted-foreground" />
                                                <span>Portal Feedback Anonim</span>
                                            </a>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            onClick={handleLogout}
                                            className="cursor-pointer text-rose-700 focus:bg-rose-50 focus:text-rose-700"
                                        >
                                            <LogOut className="h-4 w-4" />
                                            <span>Keluar</span>
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-label="Buka menu"
                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary md:hidden"
                        >
                            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                {/* Mobile Slide-down Drawer */}
                {mobileMenuOpen && (
                    <div className="border-t border-border/80 bg-background px-4 py-4 md:hidden">
                        {user && (
                            <div className="mb-3 rounded-xl bg-secondary px-4 py-3">
                                <div className="text-sm font-medium text-ink">{user.name}</div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                                    <span>{user.member_code}</span>
                                    <span>·</span>
                                    <span>
                                        {user.formatted_roles.map((r) => r.label).join(', ')}
                                    </span>
                                </div>
                            </div>
                        )}

                        <div className="divide-y divide-border/70">
                            {navItems.map((item) => {
                                const active = isItemActive(item.matchPrefix, item.exactMatch);
                                return (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`flex min-h-11 items-center justify-between gap-3 py-2.5 text-sm ${
                                            active ? 'font-semibold text-primary' : 'text-foreground'
                                        }`}
                                    >
                                        <span className="flex items-center gap-3">
                                            <item.icon className="h-4 w-4 shrink-0" />
                                            <span>{item.label}</span>
                                        </span>
                                        {item.badgeCount && (
                                            <span className="rounded-md bg-amber-100 px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-amber-800">
                                                {item.badgeCount} baru
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-secondary px-3 text-sm font-medium text-rose-700 hover:bg-rose-50"
                        >
                            <LogOut className="h-4 w-4" />
                            <span>Keluar dari Aplikasi</span>
                        </button>
                    </div>
                )}
            </header>

            {/* Main Content Canvas */}
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-10 sm:px-6 sm:pt-8 lg:px-8">
                {page.props.flash?.status && (
                    <div className="mb-6 flex items-center gap-2.5 rounded-lg bg-emerald-50/90 px-4 py-3 text-sm text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span className="font-medium">{page.props.flash.status}</span>
                    </div>
                )}

                {page.props.flash?.error && (
                    <div className="mb-6 rounded-lg bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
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
                            History Maker Semarang · Family Care Hub
                        </div>
                        <div className="text-xs text-muted-foreground">
                            Menjadi rumah yang menjangkau generasi
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <a
                            href={route('feedback.index')}
                            target="_blank"
                            rel="noreferrer"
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

            {/* Mobile-First Bottom Navigation Bar */}
            <nav
                aria-label="Navigasi bawah"
                className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border/90 bg-background/95 backdrop-blur-sm md:hidden"
            >
                <div
                    className="mx-auto grid max-w-lg"
                    style={{
                        gridTemplateColumns: `repeat(${mobilePrimaryTabs.length + (hasOverflowMenu ? 1 : 0)}, minmax(0, 1fr))`,
                    }}
                >
                    {mobilePrimaryTabs.map((item) => {
                        const active = isItemActive(item.matchPrefix, item.exactMatch);
                        return (
                            <Link
                                key={item.key}
                                href={item.href}
                                className={`relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 pt-2 pb-1 text-xs transition-colors duration-150 ${
                                    active
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-ink'
                                }`}
                            >
                                <span className="relative">
                                    <item.icon
                                        className={`h-5 w-5 ${active ? 'text-primary' : 'text-muted-foreground'}`}
                                    />
                                    {item.badgeCount && (
                                        <span className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-amber-500" />
                                    )}
                                </span>
                                <span className="truncate">{item.shortLabel}</span>
                            </Link>
                        );
                    })}

                    {hasOverflowMenu && (
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            className="flex min-h-14 flex-col items-center justify-center gap-1 px-1 pt-2 pb-1 text-xs text-muted-foreground hover:text-ink"
                        >
                            <Menu className="h-5 w-5" />
                            <span>Lainnya</span>
                        </button>
                    )}
                </div>
            </nav>
        </div>
    );
}
