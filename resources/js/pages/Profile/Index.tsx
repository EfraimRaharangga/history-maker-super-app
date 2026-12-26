import { Head, useForm } from '@inertiajs/react';
import {
    Cake,
    CheckCircle2,
    KeyRound,
    Mail,
    MapPin,
    Phone,
    Save,
    ShieldCheck,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import type { FormattedRole } from '@/types';

interface ProfilePayload {
    id: string;
    member_code: string;
    name: string;
    phone: string | null;
    email: string | null;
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

const HISTORY_MAKER_MISSIONS = [
    {
        title: 'Rumah Penerimaan yang Hangat',
        description:
            'Menyambut setiap jiwa baru dan anggota komsel tanpa penghakiman agar setiap orang merasakan kasih keluarga Allah.',
    },
    {
        title: 'Pemuridan yang Bertumbuh',
        description:
            'Membangun kedewasaan rohani melalui firman Tuhan, sharing yang jujur, serta saling menguatkan dalam doa.',
    },
    {
        title: 'Pelayanan yang Mengutus Generasi',
        description:
            'Memperlengkapi setiap anggota bertumbuh menjadi pemimpin dan pelayan yang berdampak di kampus, kerja, dan kota Semarang.',
    },
];

const HOME_TOOLTIP_ITEMS = [
    {
        title: '1. Pemuridan (Discipleship)',
        description:
            'Menolong setiap jiwa bertumbuh dalam pengenalan akan Kristus, firman Tuhan, dan karakter murid yang dewasa.',
    },
    {
        title: '2. Penerimaan (Acceptance)',
        description:
            'Menyambut setiap orang apa adanya dengan kasih Kristus sehingga komsel menjadi rumah yang aman dan hangat.',
    },
];

const REACH_TOOLTIP_ITEMS = [
    {
        title: '1. Menjangkau Keluar',
        description:
            'Menjangkau teman-teman yang belum pernah hadir di History Maker dan belum mengenal kasih Kristus.',
    },
    {
        title: '2. Menjangkau Ke Dalam',
        description:
            'Menjangkau kembali teman-teman History Maker yang lama vakum agar kembali terhubung dan bertumbuh bersama.',
    },
];

function VisionWordTooltip({
    word,
    heading,
    items,
}: {
    word: string;
    heading: string;
    items: Array<{ title: string; description: string }>;
}): React.ReactElement {
    const [open, setOpen] = React.useState(false);

    return (
        <Tooltip open={open} onOpenChange={setOpen}>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    onClick={() => setOpen((prev) => !prev)}
                    className="inline-flex cursor-help items-center rounded border-b-2 border-dashed border-primary px-1 text-primary transition-colors hover:bg-lavender/30 focus:outline-none"
                >
                    {word}
                </button>
            </TooltipTrigger>
            <TooltipContent
                side="bottom"
                align="center"
                collisionPadding={16}
                className="max-w-xs rounded-xl border border-lavender bg-card p-3.5 text-left text-foreground shadow-md sm:max-w-sm"
            >
                <div className="space-y-2.5 text-xs">
                    <p className="text-xs font-semibold text-primary">
                        {heading}
                    </p>
                    {items.map((item, idx) => (
                        <div
                            key={item.title}
                            className={idx > 0 ? 'border-t border-dashed border-border pt-2' : undefined}
                        >
                            <p className="font-semibold text-ink">{item.title}</p>
                            <p className="mt-0.5 leading-relaxed text-muted-foreground">{item.description}</p>
                        </div>
                    ))}
                </div>
            </TooltipContent>
        </Tooltip>
    );
}

export default function ProfileIndex({ profile }: ProfileIndexProps): React.ReactElement {
    const infoForm = useForm({
        email: profile.email ?? '',
        birth_date: profile.birth_date ?? '',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const handleUpdateInfo = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        infoForm.patch(route('profile.update-info'), { preserveScroll: true });
    };

    const handleUpdatePassword = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        passwordForm.put(route('profile.update-password'), {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    return (
        <AuthenticatedLayout contextLabel={profile.family_care_name ?? 'History Maker'}>
            <Head title="Profil" />

            <div className="space-y-10">
                <PageHeader
                    eyebrow="Profil & Panggilan Pelayanan"
                    title={profile.name}
                    description="Kenali visi History Maker, identitas akun, peran pelayanan Anda, serta pengaturan keamanan kata sandi."
                />

                {/* 1. Vision & Mission */}
                <section className="space-y-4">
                    <div className="rounded-xl border border-lavender/60 bg-accent p-5 sm:p-6">
                        <p className="text-xs font-medium text-primary">
                            Visi Komunitas · History Maker
                        </p>
                        <TooltipProvider delayDuration={150}>
                            <h2 className="mt-2 font-heading text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                                &ldquo;Menjadi{' '}
                                <VisionWordTooltip
                                    word="rumah"
                                    heading='Makna "Rumah"'
                                    items={HOME_TOOLTIP_ITEMS}
                                />{' '}
                                yang{' '}
                                <VisionWordTooltip
                                    word="menjangkau"
                                    heading='Makna "Menjangkau"'
                                    items={REACH_TOOLTIP_ITEMS}
                                />{' '}
                                generasi.&rdquo;
                            </h2>
                        </TooltipProvider>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        {HISTORY_MAKER_MISSIONS.map((mission, idx) => (
                            <div key={mission.title} className="rounded-xl bg-secondary/85 p-4">
                                <span className="font-mono text-xs font-medium tabular-nums text-primary">
                                    0{idx + 1}
                                </span>
                                <h3 className="mt-1 font-heading text-sm font-semibold text-ink">
                                    {mission.title}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {mission.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 2. Account Metadata & Roles */}
                <section className="grid grid-cols-1 gap-8 border-t border-border/80 pt-8 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-heading text-lg font-semibold text-ink">
                                Informasi Akun
                            </h2>
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                        profile.is_active ? 'bg-emerald-500' : 'bg-rose-500'
                                    }`}
                                />
                                <span className="tabular-nums">
                                    {profile.is_active ? 'Aktif' : 'Nonaktif'} · Bergabung{' '}
                                    {profile.joined_at_formatted}
                                </span>
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="flex items-center gap-3 rounded-xl bg-secondary/85 px-4 py-3">
                                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">ID Anggota (Login)</p>
                                    <p className="truncate font-mono text-xs font-semibold tabular-nums text-ink">
                                        {profile.member_code}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-xl bg-secondary/85 px-4 py-3">
                                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">No. HP / WhatsApp</p>
                                    <p className="truncate font-mono text-xs font-medium tabular-nums text-ink">
                                        {profile.phone || 'Belum diisi'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-xl bg-secondary/85 px-4 py-3">
                                <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">Wilayah / Rayon FC</p>
                                    <p className="truncate text-xs font-medium text-ink">
                                        {[profile.wilayah_name, profile.family_care_name]
                                            .filter(Boolean)
                                            .join(' · ') || 'Lintas Wilayah / Departemen'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-xl bg-secondary/85 px-4 py-3">
                                <Cake className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">Tanggal Lahir</p>
                                    <p className="truncate text-xs font-medium tabular-nums text-ink">
                                        {profile.birth_date_formatted || 'Belum dicantumkan'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-xl bg-secondary/85 px-4 py-3 sm:col-span-2">
                                <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">Email (Opsional)</p>
                                    <p className="truncate font-mono text-xs font-medium text-ink">
                                        {profile.email || 'Belum dicantumkan'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Roles & Calling */}
                    <div className="space-y-4 lg:col-span-5">
                        <h2 className="font-heading text-lg font-semibold text-ink">
                            Peran &amp; Mandat Pelayanan
                        </h2>
                        <div className="divide-y divide-border/70 border-t border-border/70">
                            {profile.roles.map((role) => (
                                <div key={role.value} className="py-3.5">
                                    <div className="text-sm font-semibold text-ink">
                                        {role.label}
                                    </div>
                                    {role.description && (
                                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                            {role.description}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 3. Edit Personal Info & Change Password */}
                <section className="grid grid-cols-1 gap-10 border-t border-border/80 pt-8 lg:grid-cols-2">
                    <form onSubmit={handleUpdateInfo} className="space-y-4">
                        <div>
                            <h3 className="font-heading text-lg font-semibold text-ink">
                                Lengkapi Data Pribadi
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Perbarui email opsional dan tanggal lahir
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="profile-email">Email (Opsional)</Label>
                            <Input
                                id="profile-email"
                                type="email"
                                value={infoForm.data.email}
                                onChange={(e) => infoForm.setData('email', e.target.value)}
                                placeholder="nama@email.com"
                                className="h-11 bg-card text-base sm:h-10 sm:text-sm"
                            />
                            <InputError message={infoForm.errors.email} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="profile-birth-date">Tanggal Lahir</Label>
                            <Input
                                id="profile-birth-date"
                                type="date"
                                value={infoForm.data.birth_date}
                                onChange={(e) => infoForm.setData('birth_date', e.target.value)}
                                className="h-11 bg-card text-base sm:h-10 sm:text-sm"
                            />
                            <InputError message={infoForm.errors.birth_date} />
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <Button
                                type="submit"
                                disabled={infoForm.processing}
                                className="h-11 w-full bg-primary text-primary-foreground hover:bg-[#6534C4] sm:h-10 sm:w-auto"
                            >
                                <Save className="h-4 w-4" />
                                <span>{infoForm.processing ? 'Menyimpan...' : 'Simpan Profil'}</span>
                            </Button>
                            {infoForm.recentlySuccessful && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                    <CheckCircle2 className="h-4 w-4" />
                                    Tersimpan
                                </span>
                            )}
                        </div>
                    </form>

                    <form onSubmit={handleUpdatePassword} className="space-y-4">
                        <div>
                            <h3 className="font-heading text-lg font-semibold text-ink">
                                Ubah Kata Sandi
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Minimal 8 karakter
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="current_password">Kata Sandi Saat Ini</Label>
                            <Input
                                id="current_password"
                                type="password"
                                autoComplete="current-password"
                                required
                                value={passwordForm.data.current_password}
                                onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                className="h-11 bg-card text-base sm:h-10 sm:text-sm"
                            />
                            <InputError message={passwordForm.errors.current_password} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="new_password">Kata Sandi Baru</Label>
                            <Input
                                id="new_password"
                                type="password"
                                autoComplete="new-password"
                                required
                                value={passwordForm.data.password}
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                placeholder="Minimal 8 karakter"
                                className="h-11 bg-card text-base sm:h-10 sm:text-sm"
                            />
                            <InputError message={passwordForm.errors.password} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="password_confirmation">Konfirmasi Kata Sandi Baru</Label>
                            <Input
                                id="password_confirmation"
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
                            className="h-11 w-full bg-primary text-primary-foreground hover:bg-[#6534C4] sm:h-10 sm:w-auto"
                        >
                            <KeyRound className="h-4 w-4" />
                            <span>
                                {passwordForm.processing ? 'Memperbarui...' : 'Simpan Kata Sandi Baru'}
                            </span>
                        </Button>
                    </form>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
