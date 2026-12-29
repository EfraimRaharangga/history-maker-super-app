import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AtSign,
    Briefcase,
    Cake,
    Camera,
    Home as HomeIcon,
    KeyRound,
    Mail,
    MapPin,
    Monitor,
    Moon,
    Pencil,
    Phone,
    RotateCcw,
    ShieldCheck,
    Sun,
    Trash2,
    User as UserIcon,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { AreaCombobox } from '@/components/shared/AreaCombobox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { useAppPreferences } from '@/hooks/use-app-preferences';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import {
    DISTRICT_NAMES,
    getSubDistrictSuggestions,
    isKnownDistrict,
} from '@/data/semarang-areas';
import type { ThemePreference } from '@/lib/preferences';
import type { FormattedRole, SharedData } from '@/types';

interface ProfilePayload {
    id: string;
    member_code: string;
    name: string;
    phone: string | null;
    email: string | null;
    instagram_handle: string | null;
    instagram_url: string | null;
    district: string | null;
    sub_district: string | null;
    address: string | null;
    formatted_address: string | null;
    google_maps_url: string | null;
    avatar_url: string | null;
    birth_date: string | null;
    birth_date_formatted: string | null;
    joined_at_formatted: string;
    wilayah_name: string | null;
    family_care_name: string | null;
    family_care_region: string | null;
    is_active: boolean;
    roles: FormattedRole[];
}

interface ProfileIndexProps {
    profile: ProfilePayload;
}

type ActiveSheet =
    | 'avatar'
    | 'name'
    | 'email'
    | 'instagram'
    | 'address'
    | 'birth_date'
    | 'password'
    | null;

function getInitials(name: string): string {
    const parts = name
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (parts.length === 0) return 'HM';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function ProfileIndex({ profile }: ProfileIndexProps): React.ReactElement {
    const page = usePage<SharedData>();
    const abilities = page.props.auth?.user?.abilities;
    const {
        preferences,
        setTheme,
        setShowHomeCalendar,
        setShowHomeBanner,
        resetPreferences,
        isDefault,
    } = useAppPreferences();
    const [resetNotice, setResetNotice] = React.useState(false);
    const resetNoticeTimerRef = React.useRef<number | null>(null);

    const [activeSheet, setActiveSheet] = React.useState<ActiveSheet>(null);
    const [avatarPreviewUrl, setAvatarPreviewUrl] = React.useState<string | null>(null);
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);

    const nameForm = useForm({ name: profile.name });
    const emailForm = useForm({ email: profile.email ?? '' });
    const instagramForm = useForm({ instagram_handle: profile.instagram_handle ?? '' });
    const addressForm = useForm({
        district: profile.district ?? '',
        sub_district: profile.sub_district ?? '',
        address: profile.address ?? '',
    });
    const birthDateForm = useForm({ birth_date: profile.birth_date ?? '' });
    const avatarForm = useForm({ avatar: null as File | null });
    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const subDistrictSuggestions = React.useMemo(
        () => getSubDistrictSuggestions(addressForm.data.district),
        [addressForm.data.district],
    );

    React.useEffect(() => {
        return () => {
            if (avatarPreviewUrl) {
                URL.revokeObjectURL(avatarPreviewUrl);
            }
        };
    }, [avatarPreviewUrl]);

    React.useEffect(() => {
        return () => {
            if (resetNoticeTimerRef.current !== null) {
                window.clearTimeout(resetNoticeTimerRef.current);
            }
        };
    }, []);

    const handleResetPreferences = (): void => {
        resetPreferences();
        setResetNotice(true);
        if (resetNoticeTimerRef.current !== null) {
            window.clearTimeout(resetNoticeTimerRef.current);
        }
        resetNoticeTimerRef.current = window.setTimeout(() => {
            setResetNotice(false);
        }, 3000);
    };

    const themeOptions: Array<{
        value: ThemePreference;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
    }> = [
        { value: 'light', label: 'Terang', icon: Sun },
        { value: 'dark', label: 'Gelap', icon: Moon },
        { value: 'system', label: 'Ikuti Perangkat', icon: Monitor },
    ];

    const openSheet = (sheet: ActiveSheet): void => {
        if (sheet === 'name') {
            nameForm.setData('name', profile.name);
            nameForm.clearErrors();
        } else if (sheet === 'email') {
            emailForm.setData('email', profile.email ?? '');
            emailForm.clearErrors();
        } else if (sheet === 'instagram') {
            instagramForm.setData('instagram_handle', profile.instagram_handle ?? '');
            instagramForm.clearErrors();
        } else if (sheet === 'address') {
            addressForm.setData({
                district: profile.district ?? '',
                sub_district: profile.sub_district ?? '',
                address: profile.address ?? '',
            });
            addressForm.clearErrors();
        } else if (sheet === 'birth_date') {
            birthDateForm.setData('birth_date', profile.birth_date ?? '');
            birthDateForm.clearErrors();
        } else if (sheet === 'password') {
            passwordForm.reset();
            passwordForm.clearErrors();
        } else if (sheet === 'avatar') {
            avatarForm.reset();
            avatarForm.clearErrors();
            if (avatarPreviewUrl) {
                URL.revokeObjectURL(avatarPreviewUrl);
                setAvatarPreviewUrl(null);
            }
        }
        setActiveSheet(sheet);
    };

    const closeSheet = (): void => {
        setActiveSheet(null);
        if (avatarPreviewUrl) {
            URL.revokeObjectURL(avatarPreviewUrl);
            setAvatarPreviewUrl(null);
        }
    };

    const handleNameSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        nameForm.patch(route('profile.update-info'), {
            preserveScroll: true,
            onSuccess: () => closeSheet(),
        });
    };

    const handleEmailSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        emailForm.patch(route('profile.update-info'), {
            preserveScroll: true,
            onSuccess: () => closeSheet(),
        });
    };

    const handleInstagramSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        instagramForm.patch(route('profile.update-info'), {
            preserveScroll: true,
            onSuccess: () => closeSheet(),
        });
    };

    const handleAddressSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        addressForm.patch(route('profile.update-info'), {
            preserveScroll: true,
            onSuccess: () => closeSheet(),
        });
    };

    const handleBirthDateSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        birthDateForm.patch(route('profile.update-info'), {
            preserveScroll: true,
            onSuccess: () => closeSheet(),
        });
    };

    const handlePasswordSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        passwordForm.put(route('profile.update-password'), {
            preserveScroll: true,
            onSuccess: () => {
                passwordForm.reset();
                closeSheet();
            },
        });
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        const file = e.target.files?.[0] ?? null;
        avatarForm.setData('avatar', file);
        if (avatarPreviewUrl) {
            URL.revokeObjectURL(avatarPreviewUrl);
        }
        setAvatarPreviewUrl(file ? URL.createObjectURL(file) : null);
    };

    const handleAvatarSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (!avatarForm.data.avatar) return;
        avatarForm.post(route('profile.update-avatar'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => closeSheet(),
        });
    };

    const handleAvatarDelete = (): void => {
        router.delete(route('profile.destroy-avatar'), {
            preserveScroll: true,
            onSuccess: () => closeSheet(),
        });
    };

    const wilayahRayonLabel =
        [profile.wilayah_name, profile.family_care_name].filter(Boolean).join(' · ') ||
        'Lintas Wilayah / Departemen';

    return (
        <AuthenticatedLayout contextLabel={profile.family_care_name ?? 'Profil'}>
            <Head title="Profil" />

            <div className="mx-auto max-w-xl space-y-6 pb-4">
                {/* Centered WhatsApp-Style Avatar Block */}
                <section className="flex flex-col items-center gap-3 pt-2 text-center">
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => openSheet('avatar')}
                            aria-label="Ubah foto profil"
                            className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-lavender/60 bg-accent transition-opacity duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-32 sm:w-32"
                        >
                            {profile.avatar_url ? (
                                <img
                                    src={profile.avatar_url}
                                    alt={profile.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <span className="font-heading text-3xl font-semibold text-primary sm:text-4xl">
                                    {getInitials(profile.name)}
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => openSheet('avatar')}
                            aria-label="Unggah foto profil"
                            className="absolute right-0 bottom-0 inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-sm transition-colors duration-150 hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <Camera className="h-4 w-4" />
                        </button>
                    </div>

                    <div className="space-y-1">
                        <h1 className="font-heading text-xl font-semibold tracking-tight text-ink">
                            {profile.name}
                        </h1>
                        <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                    profile.is_active ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                            />
                            <span className="tabular-nums">
                                {profile.is_active ? 'Aktif' : 'Nonaktif'} · Bergabung{' '}
                                {profile.joined_at_formatted}
                            </span>
                        </div>
                    </div>
                </section>

                {/* WhatsApp-Style Vertical Row List */}
                <section className="divide-y divide-border/70 border-y border-border/70">
                    {/* Name (Editable) */}
                    <button
                        type="button"
                        onClick={() => openSheet('name')}
                        className="flex min-h-16 w-full items-center gap-4 px-2 py-3.5 text-left transition-colors duration-150 hover:bg-secondary/60"
                    >
                        <UserIcon className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">Nama</p>
                            <p className="truncate text-sm font-medium text-ink">{profile.name}</p>
                        </div>
                        <Pencil className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    {/* Email (Editable) */}
                    <button
                        type="button"
                        onClick={() => openSheet('email')}
                        className="flex min-h-16 w-full items-center gap-4 px-2 py-3.5 text-left transition-colors duration-150 hover:bg-secondary/60"
                    >
                        <Mail className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">Email</p>
                            <p
                                className={`truncate text-sm font-medium ${
                                    profile.email ? 'text-ink' : 'text-primary'
                                }`}
                            >
                                {profile.email || 'Tambahkan email'}
                            </p>
                        </div>
                        <Pencil className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    {/* Birth Date (Editable) */}
                    <button
                        type="button"
                        onClick={() => openSheet('birth_date')}
                        className="flex min-h-16 w-full items-center gap-4 px-2 py-3.5 text-left transition-colors duration-150 hover:bg-secondary/60"
                    >
                        <Cake className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">Tanggal Lahir</p>
                            <p
                                className={`truncate text-sm font-medium tabular-nums ${
                                    profile.birth_date_formatted ? 'text-ink' : 'text-primary'
                                }`}
                            >
                                {profile.birth_date_formatted || 'Atur tanggal lahir'}
                            </p>
                        </div>
                        <Pencil className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    {/* Instagram (Editable) */}
                    <button
                        type="button"
                        onClick={() => openSheet('instagram')}
                        className="flex min-h-16 w-full items-center gap-4 px-2 py-3.5 text-left transition-colors duration-150 hover:bg-secondary/60"
                    >
                        <AtSign className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">Instagram</p>
                            <p
                                className={`truncate text-sm font-medium ${
                                    profile.instagram_handle ? 'text-ink' : 'text-primary'
                                }`}
                            >
                                {profile.instagram_handle
                                    ? `@${profile.instagram_handle}`
                                    : 'Tambahkan Instagram'}
                            </p>
                        </div>
                        <Pencil className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    {/* Alamat Domisili (Editable, Private) */}
                    <button
                        type="button"
                        onClick={() => openSheet('address')}
                        className="flex min-h-16 w-full items-center gap-4 px-2 py-3.5 text-left transition-colors duration-150 hover:bg-secondary/60"
                    >
                        <HomeIcon className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">Alamat Domisili</p>
                            <p
                                className={`line-clamp-2 text-sm font-medium ${
                                    profile.formatted_address ? 'text-ink' : 'text-primary'
                                }`}
                            >
                                {profile.formatted_address || 'Tambahkan alamat domisili'}
                            </p>
                        </div>
                        <Pencil className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    {/* Password (Editable) */}
                    <button
                        type="button"
                        onClick={() => openSheet('password')}
                        className="flex min-h-16 w-full items-center gap-4 px-2 py-3.5 text-left transition-colors duration-150 hover:bg-secondary/60"
                    >
                        <KeyRound className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">Kata Sandi</p>
                            <p className="truncate text-sm font-medium text-primary">
                                Ubah kata sandi akun
                            </p>
                        </div>
                        <Pencil className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    {/* Phone (Read-Only) */}
                    <div className="flex min-h-16 w-full items-center gap-4 px-2 py-3.5">
                        <Phone className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">Nomor HP / WhatsApp</p>
                            <p className="truncate font-mono text-sm font-medium tabular-nums text-ink">
                                {profile.phone || 'Belum diisi'}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Dikelola oleh Leader melalui direktori anggota
                            </p>
                        </div>
                    </div>

                    {/* Member ID (Read-Only) */}
                    <div className="flex min-h-16 w-full items-center gap-4 px-2 py-3.5">
                        <ShieldCheck className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">ID Anggota (Login)</p>
                            <p className="truncate font-mono text-sm font-semibold tabular-nums text-ink">
                                {profile.member_code}
                            </p>
                        </div>
                    </div>

                    {/* Wilayah / Rayon (Read-Only) */}
                    <div className="flex min-h-16 w-full items-center gap-4 px-2 py-3.5">
                        <MapPin className="h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">Wilayah / Rayon FC</p>
                            <p className="text-sm font-medium text-ink">{wilayahRayonLabel}</p>
                        </div>
                    </div>

                    {/* Roles & Calling (Read-Only) */}
                    <div className="flex min-h-16 w-full items-start gap-4 px-2 py-4">
                        <Briefcase className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1 space-y-2.5">
                            <p className="text-xs text-muted-foreground">
                                Peran &amp; Mandat Pelayanan
                            </p>
                            <div className="space-y-2">
                                {profile.roles.map((role) => (
                                    <div key={role.value}>
                                        <p className="text-sm font-medium text-ink">{role.label}</p>
                                        {role.description && (
                                            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                                {role.description}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Inline Display Preferences (localStorage only) */}
                <section
                    id="pengaturan-tampilan"
                    aria-labelledby="pengaturan-tampilan-heading"
                    className="space-y-5 border-t border-border/70 pt-6"
                >
                    <div className="space-y-1 px-2">
                        <h2
                            id="pengaturan-tampilan-heading"
                            className="font-heading text-base font-semibold text-ink"
                        >
                            Pengaturan Tampilan
                        </h2>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            Preferensi ini disimpan khusus di perangkat ini.
                        </p>
                    </div>

                    {/* Theme Segmented Control */}
                    <div className="space-y-2 px-2">
                        <span className="block text-xs font-medium text-foreground">
                            Tema Tampilan
                        </span>
                        <div
                            role="radiogroup"
                            aria-label="Tema tampilan"
                            className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1"
                        >
                            {themeOptions.map((option) => {
                                const selected = preferences.theme === option.value;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        onClick={() => setTheme(option.value)}
                                        className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-10 sm:flex-row sm:gap-1.5 ${
                                            selected
                                                ? 'bg-card text-ink shadow-xs'
                                                : 'text-muted-foreground hover:text-ink'
                                        }`}
                                    >
                                        <option.icon className="h-4 w-4 shrink-0" />
                                        <span className="text-center leading-tight">
                                            {option.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Home Display Toggles */}
                    {(abilities?.is_head_depart_fc || abilities?.can_view_events) && (
                        <div className="divide-y divide-border/70 border-y border-border/70">
                            {abilities?.is_head_depart_fc && (
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={preferences.showHomeCalendar}
                                    onClick={() =>
                                        setShowHomeCalendar(!preferences.showHomeCalendar)
                                    }
                                    className="flex min-h-14 w-full items-center justify-between gap-4 px-2 py-3 text-left transition-colors duration-150 hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium text-ink">
                                            Kalender di Beranda
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {preferences.showHomeCalendar
                                                ? 'Ditampilkan'
                                                : 'Disembunyikan'}
                                            {' · '}Ikon Kalender tetap tersedia di pintasan cepat
                                            Beranda.
                                        </p>
                                    </div>
                                    <span
                                        aria-hidden="true"
                                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 ${
                                            preferences.showHomeCalendar
                                                ? 'bg-primary'
                                                : 'bg-input'
                                        }`}
                                    >
                                        <span
                                            className={`inline-block h-4 w-4 rounded-full bg-card shadow-xs transition-transform duration-150 ${
                                                preferences.showHomeCalendar
                                                    ? 'translate-x-6'
                                                    : 'translate-x-1'
                                            }`}
                                        />
                                    </span>
                                </button>
                            )}

                            {abilities?.can_view_events && (
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={preferences.showHomeBanner}
                                    onClick={() => setShowHomeBanner(!preferences.showHomeBanner)}
                                    className="flex min-h-14 w-full items-center justify-between gap-4 px-2 py-3 text-left transition-colors duration-150 hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium text-ink">
                                            Banner Beranda
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {preferences.showHomeBanner
                                                ? 'Ditampilkan'
                                                : 'Disembunyikan'}
                                            {' · '}Tampilkan informasi banner di bagian atas
                                            Beranda.
                                        </p>
                                    </div>
                                    <span
                                        aria-hidden="true"
                                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 ${
                                            preferences.showHomeBanner ? 'bg-primary' : 'bg-input'
                                        }`}
                                    >
                                        <span
                                            className={`inline-block h-4 w-4 rounded-full bg-card shadow-xs transition-transform duration-150 ${
                                                preferences.showHomeBanner
                                                    ? 'translate-x-6'
                                                    : 'translate-x-1'
                                            }`}
                                        />
                                    </span>
                                </button>
                            )}
                        </div>
                    )}

                    {/* Reset Preferences Button */}
                    <div className="flex flex-col items-start gap-2 px-2 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleResetPreferences}
                            disabled={isDefault}
                            className="h-11 w-full rounded-lg sm:h-10 sm:w-auto"
                        >
                            <RotateCcw className="h-4 w-4" />
                            <span>Reset Pengaturan Tampilan</span>
                        </Button>
                        {resetNotice && (
                            <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400">
                                Pengaturan tampilan dikembalikan ke bawaan.
                            </p>
                        )}
                    </div>
                </section>
            </div>

            {/* Bottom Sheet: Avatar Upload */}
            <Sheet open={activeSheet === 'avatar'} onOpenChange={(open) => !open && closeSheet()}>
                <SheetContent
                    side="bottom"
                    className="max-h-[90dvh] overflow-y-auto px-5 pt-5 pb-6 sm:mx-auto sm:max-w-lg sm:rounded-t-2xl"
                >
                    <SheetHeader className="text-left">
                        <SheetTitle>Foto Profil</SheetTitle>
                        <SheetDescription>
                            Foto otomatis dikompres kecil (&lt; 80KB, rasio 1:1) agar hemat ruang penyimpanan.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleAvatarSubmit} className="mt-5 space-y-5">
                        <div className="flex flex-col items-center gap-4">
                            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-lavender/60 bg-accent">
                                {avatarPreviewUrl || profile.avatar_url ? (
                                    <img
                                        src={avatarPreviewUrl ?? profile.avatar_url ?? ''}
                                        alt={profile.name}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <span className="font-heading text-3xl font-semibold text-primary">
                                        {getInitials(profile.name)}
                                    </span>
                                )}
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleAvatarChange}
                                className="hidden"
                            />

                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => fileInputRef.current?.click()}
                                className="h-11 w-full rounded-lg bg-card sm:h-10"
                            >
                                <Camera className="h-4 w-4" />
                                <span>
                                    {avatarForm.data.avatar ? 'Ganti Foto Terpilih' : 'Pilih Foto'}
                                </span>
                            </Button>
                            <InputError message={avatarForm.errors.avatar} />
                        </div>

                        <div className="space-y-2.5">
                            <Button
                                type="submit"
                                disabled={!avatarForm.data.avatar || avatarForm.processing}
                                className="h-11 w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                {avatarForm.processing ? 'Mengompres & Menyimpan...' : 'Simpan Foto'}
                            </Button>

                            {profile.avatar_url && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={handleAvatarDelete}
                                    className="h-11 w-full rounded-full text-rose-700 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                                >
                                    <Trash2 className="h-4 w-4" />
                                    <span>Hapus Foto Profil</span>
                                </Button>
                            )}
                        </div>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Bottom Sheet: Edit Name */}
            <Sheet open={activeSheet === 'name'} onOpenChange={(open) => !open && closeSheet()}>
                <SheetContent
                    side="bottom"
                    className="max-h-[90dvh] overflow-y-auto px-5 pt-5 pb-6 sm:mx-auto sm:max-w-lg sm:rounded-t-2xl"
                >
                    <SheetHeader className="text-left">
                        <SheetTitle>Nama</SheetTitle>
                        <SheetDescription>
                            Nama ini akan tampil di profil, absensi, dan direktori anggota FC.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleNameSubmit} className="mt-5 space-y-5">
                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-name">Nama lengkap</Label>
                            <Input
                                id="sheet-name"
                                required
                                maxLength={120}
                                autoFocus
                                value={nameForm.data.name}
                                onChange={(e) => nameForm.setData('name', e.target.value)}
                                className="h-12 rounded-xl border-primary/50 bg-card text-base focus-visible:border-primary focus-visible:ring-primary sm:h-11 sm:text-sm"
                            />
                            <div className="flex items-center justify-between gap-2">
                                <InputError message={nameForm.errors.name} />
                                <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">
                                    {nameForm.data.name.length}/120
                                </span>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            disabled={nameForm.processing}
                            className="h-11 w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            {nameForm.processing ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Bottom Sheet: Edit Email */}
            <Sheet open={activeSheet === 'email'} onOpenChange={(open) => !open && closeSheet()}>
                <SheetContent
                    side="bottom"
                    className="max-h-[90dvh] overflow-y-auto px-5 pt-5 pb-6 sm:mx-auto sm:max-w-lg sm:rounded-t-2xl"
                >
                    <SheetHeader className="text-left">
                        <SheetTitle>Email</SheetTitle>
                        <SheetDescription>
                            Email bersifat opsional dan dapat dikosongkan bila belum ingin diisi.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleEmailSubmit} className="mt-5 space-y-5">
                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-email">Alamat email</Label>
                            <Input
                                id="sheet-email"
                                type="email"
                                autoFocus
                                placeholder="nama@email.com"
                                value={emailForm.data.email}
                                onChange={(e) => emailForm.setData('email', e.target.value)}
                                className="h-12 rounded-xl border-primary/50 bg-card text-base focus-visible:border-primary focus-visible:ring-primary sm:h-11 sm:text-sm"
                            />
                            <InputError message={emailForm.errors.email} />
                        </div>

                        <Button
                            type="submit"
                            disabled={emailForm.processing}
                            className="h-11 w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            {emailForm.processing ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Bottom Sheet: Edit Instagram */}
            <Sheet
                open={activeSheet === 'instagram'}
                onOpenChange={(open) => !open && closeSheet()}
            >
                <SheetContent
                    side="bottom"
                    className="max-h-[90dvh] overflow-y-auto px-5 pt-5 pb-6 sm:mx-auto sm:max-w-lg sm:rounded-t-2xl"
                >
                    <SheetHeader className="text-left">
                        <SheetTitle>Instagram</SheetTitle>
                        <SheetDescription>
                            Cukup masukkan username, @username, atau tautan profil Instagram Anda.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleInstagramSubmit} className="mt-5 space-y-5">
                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-instagram">Username Instagram</Label>
                            <Input
                                id="sheet-instagram"
                                autoFocus
                                placeholder="Contoh: @username atau instagram.com/username"
                                value={instagramForm.data.instagram_handle}
                                onChange={(e) =>
                                    instagramForm.setData('instagram_handle', e.target.value)
                                }
                                className="h-12 rounded-xl border-primary/50 bg-card text-base focus-visible:border-primary focus-visible:ring-primary sm:h-11 sm:text-sm"
                            />
                            <InputError message={instagramForm.errors.instagram_handle} />
                            <p className="text-xs text-muted-foreground">
                                Kosongkan jika ingin menghapus username Instagram dari profil.
                            </p>
                        </div>

                        <Button
                            type="submit"
                            disabled={instagramForm.processing}
                            className="h-11 w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            {instagramForm.processing ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Bottom Sheet: Edit Address (District, Sub-district, Full Address) */}
            <Sheet open={activeSheet === 'address'} onOpenChange={(open) => !open && closeSheet()}>
                <SheetContent
                    side="bottom"
                    className="max-h-[90dvh] overflow-y-auto px-5 pt-5 pb-6 sm:mx-auto sm:max-w-lg sm:rounded-t-2xl"
                >
                    <SheetHeader className="text-left">
                        <SheetTitle>Alamat Domisili</SheetTitle>
                        <SheetDescription>
                            Alamat bersifat privat dan hanya dapat dilihat oleh Anda serta Leader FC yang berwenang.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleAddressSubmit} className="mt-5 space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-district">Kecamatan</Label>
                            <AreaCombobox
                                id="sheet-district"
                                value={addressForm.data.district}
                                options={DISTRICT_NAMES}
                                placeholder="Pilih kecamatan"
                                searchPlaceholder="Cari kecamatan..."
                                onChange={(nextDistrict) => {
                                    const nextOptions = getSubDistrictSuggestions(nextDistrict);
                                    const keepSub =
                                        !isKnownDistrict(nextDistrict) ||
                                        nextOptions.some(
                                            (opt) =>
                                                opt.toLowerCase() ===
                                                addressForm.data.sub_district.toLowerCase(),
                                        );
                                    addressForm.setData((prev) => ({
                                        ...prev,
                                        district: nextDistrict,
                                        sub_district: keepSub ? prev.sub_district : '',
                                    }));
                                }}
                            />
                            <InputError message={addressForm.errors.district} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-sub-district">Kelurahan / Desa</Label>
                            <AreaCombobox
                                id="sheet-sub-district"
                                value={addressForm.data.sub_district}
                                options={subDistrictSuggestions}
                                placeholder="Pilih kelurahan / desa"
                                searchPlaceholder="Cari kelurahan / desa..."
                                onChange={(nextSub) =>
                                    addressForm.setData('sub_district', nextSub)
                                }
                            />
                            <InputError message={addressForm.errors.sub_district} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-address">Alamat Lengkap &amp; Patokan</Label>
                            <textarea
                                id="sheet-address"
                                rows={3}
                                maxLength={500}
                                placeholder="Contoh: Jl. Tembalang Baru No. 12, dekat indomaret"
                                value={addressForm.data.address}
                                onChange={(e) => addressForm.setData('address', e.target.value)}
                                className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                            />
                            <InputError message={addressForm.errors.address} />
                        </div>

                        <Button
                            type="submit"
                            disabled={addressForm.processing}
                            className="h-11 w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            {addressForm.processing ? 'Menyimpan...' : 'Simpan Alamat'}
                        </Button>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Bottom Sheet: Edit Birth Date */}
            <Sheet
                open={activeSheet === 'birth_date'}
                onOpenChange={(open) => !open && closeSheet()}
            >
                <SheetContent
                    side="bottom"
                    className="max-h-[90dvh] overflow-y-auto px-5 pt-5 pb-6 sm:mx-auto sm:max-w-lg sm:rounded-t-2xl"
                >
                    <SheetHeader className="text-left">
                        <SheetTitle>Tanggal Lahir</SheetTitle>
                        <SheetDescription>
                            Digunakan untuk pengingat ulang tahun di kalender Rayon FC.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleBirthDateSubmit} className="mt-5 space-y-5">
                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-birth-date">Tanggal lahir</Label>
                            <Input
                                id="sheet-birth-date"
                                type="date"
                                autoFocus
                                value={birthDateForm.data.birth_date}
                                onChange={(e) => birthDateForm.setData('birth_date', e.target.value)}
                                className="h-12 rounded-xl border-primary/50 bg-card text-base focus-visible:border-primary focus-visible:ring-primary sm:h-11 sm:text-sm"
                            />
                            <InputError message={birthDateForm.errors.birth_date} />
                        </div>

                        <Button
                            type="submit"
                            disabled={birthDateForm.processing}
                            className="h-11 w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            {birthDateForm.processing ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Bottom Sheet: Update Password */}
            <Sheet open={activeSheet === 'password'} onOpenChange={(open) => !open && closeSheet()}>
                <SheetContent
                    side="bottom"
                    className="max-h-[90dvh] overflow-y-auto px-5 pt-5 pb-6 sm:mx-auto sm:max-w-lg sm:rounded-t-2xl"
                >
                    <SheetHeader className="text-left">
                        <SheetTitle>Ubah Kata Sandi</SheetTitle>
                        <SheetDescription>
                            Gunakan minimal 8 karakter untuk menjaga keamanan akun Anda.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-current-password">Kata sandi saat ini</Label>
                            <Input
                                id="sheet-current-password"
                                type="password"
                                autoComplete="current-password"
                                required
                                value={passwordForm.data.current_password}
                                onChange={(e) =>
                                    passwordForm.setData('current_password', e.target.value)
                                }
                                className="h-11 bg-card text-base sm:h-10 sm:text-sm"
                            />
                            <InputError message={passwordForm.errors.current_password} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-new-password">Kata sandi baru</Label>
                            <Input
                                id="sheet-new-password"
                                type="password"
                                autoComplete="new-password"
                                required
                                placeholder="Minimal 8 karakter"
                                value={passwordForm.data.password}
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                className="h-11 bg-card text-base sm:h-10 sm:text-sm"
                            />
                            <InputError message={passwordForm.errors.password} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="sheet-password-confirmation">
                                Konfirmasi kata sandi baru
                            </Label>
                            <Input
                                id="sheet-password-confirmation"
                                type="password"
                                autoComplete="new-password"
                                required
                                value={passwordForm.data.password_confirmation}
                                onChange={(e) =>
                                    passwordForm.setData('password_confirmation', e.target.value)
                                }
                                className="h-11 bg-card text-base sm:h-10 sm:text-sm"
                            />
                            <InputError message={passwordForm.errors.password_confirmation} />
                        </div>

                        <Button
                            type="submit"
                            disabled={passwordForm.processing}
                            className="mt-2 h-11 w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            {passwordForm.processing ? 'Memperbarui...' : 'Simpan Kata Sandi'}
                        </Button>
                    </form>
                </SheetContent>
            </Sheet>
        </AuthenticatedLayout>
    );
}
