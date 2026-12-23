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
                    className="inline-flex cursor-help items-center rounded border-b-2 border-dashed border-indigo-600 px-1 text-indigo-700 transition-colors hover:bg-indigo-100/70 focus:outline-none"
                >
                    {word}
                </button>
            </TooltipTrigger>
            <TooltipContent
                side="bottom"
                align="center"
                className="max-w-xs border border-indigo-200 bg-white p-3.5 text-left text-stone-800 shadow-md sm:max-w-sm"
            >
                <div className="space-y-2.5 text-xs">
                    <p className="font-mono text-[10px] font-semibold tracking-wider text-indigo-700 uppercase">
                        {heading}
                    </p>
                    {items.map((item, idx) => (
                        <div
                            key={item.title}
                            className={idx > 0 ? 'border-t border-dashed border-stone-200 pt-2' : undefined}
                        >
                            <p className="font-semibold text-stone-900">{item.title}</p>
                            <p className="mt-0.5 leading-relaxed text-stone-600">{item.description}</p>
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
                    <div className="rounded-lg bg-indigo-50/70 p-5 sm:p-6">
                        <p className="font-mono text-[11px] font-medium tracking-wider text-indigo-700 uppercase">
                            Visi Komunitas · History Maker
                        </p>
                        <TooltipProvider delayDuration={150}>
                            <h2 className="mt-2 font-heading text-xl font-semibold tracking-tight text-stone-900 sm:text-2xl">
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
                            <div key={mission.title} className="rounded-lg bg-stone-100/70 p-4">
                                <span className="font-mono text-xs font-medium text-indigo-600">
                                    0{idx + 1}
                                </span>
                                <h3 className="mt-1 font-heading text-sm font-semibold text-stone-900">
                                    {mission.title}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                                    {mission.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 2. Account Metadata & Roles */}
                <section className="grid grid-cols-1 gap-8 border-t border-stone-200/80 pt-8 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-heading text-lg font-semibold text-stone-900">
                                Informasi Akun
                            </h2>
                            <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                        profile.is_active ? 'bg-emerald-500' : 'bg-rose-500'
                                    }`}
                                />
                                <span>
                                    {profile.is_active ? 'Aktif' : 'Nonaktif'} · Bergabung{' '}
                                    {profile.joined_at_formatted}
                                </span>
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="flex items-center gap-3 rounded-lg bg-stone-100/70 px-4 py-3">
                                <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" />
                                <div className="min-w-0">
                                    <p className="text-[11px] text-stone-500">ID Anggota (Login)</p>
                                    <p className="truncate font-mono text-xs font-semibold text-stone-900">
                                        {profile.member_code}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-lg bg-stone-100/70 px-4 py-3">
                                <Phone className="h-4 w-4 shrink-0 text-stone-400" />
                                <div className="min-w-0">
                                    <p className="text-[11px] text-stone-500">No. HP / WhatsApp</p>
                                    <p className="truncate font-mono text-xs font-medium text-stone-900">
                                        {profile.phone || 'Belum diisi'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-lg bg-stone-100/70 px-4 py-3">
                                <MapPin className="h-4 w-4 shrink-0 text-stone-400" />
                                <div className="min-w-0">
                                    <p className="text-[11px] text-stone-500">Wilayah / Rayon FC</p>
                                    <p className="truncate text-xs font-medium text-stone-900">
                                        {[profile.wilayah_name, profile.family_care_name]
                                            .filter(Boolean)
                                            .join(' · ') || 'Lintas Wilayah / Departemen'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-lg bg-stone-100/70 px-4 py-3">
                                <Cake className="h-4 w-4 shrink-0 text-stone-400" />
                                <div className="min-w-0">
                                    <p className="text-[11px] text-stone-500">Tanggal Lahir</p>
                                    <p className="truncate text-xs font-medium text-stone-900">
                                        {profile.birth_date_formatted || 'Belum dicantumkan'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-lg bg-stone-100/70 px-4 py-3 sm:col-span-2">
                                <Mail className="h-4 w-4 shrink-0 text-stone-400" />
                                <div className="min-w-0">
                                    <p className="text-[11px] text-stone-500">Email (Opsional)</p>
                                    <p className="truncate font-mono text-xs font-medium text-stone-900">
                                        {profile.email || 'Belum dicantumkan'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Roles & Calling */}
                    <div className="space-y-4 lg:col-span-5">
                        <h2 className="font-heading text-lg font-semibold text-stone-900">
                            Peran &amp; Mandat Pelayanan
                        </h2>
                        <div className="divide-y divide-stone-200/70 border-t border-stone-200/70">
                            {profile.roles.map((role) => (
                                <div key={role.value} className="py-3.5">
                                    <div className="text-sm font-semibold text-stone-900">
                                        {role.label}
                                    </div>
                                    {role.description && (
                                        <p className="mt-1 text-xs leading-relaxed text-stone-500">
                                            {role.description}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 3. Edit Personal Info & Change Password */}
                <section className="grid grid-cols-1 gap-10 border-t border-stone-200/80 pt-8 lg:grid-cols-2">
                    <form onSubmit={handleUpdateInfo} className="space-y-4">
                        <div>
                            <h3 className="font-heading text-lg font-semibold text-stone-900">
                                Lengkapi Data Pribadi
                            </h3>
                            <p className="text-xs text-stone-500">
                                Perbarui email opsional dan tanggal lahir agar tim FC dapat mengingat hari spesial Anda.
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
                                className="h-10 bg-white"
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
                                className="h-10 bg-white"
                            />
                            <InputError message={infoForm.errors.birth_date} />
                        </div>

                        <div className="flex items-center gap-3 pt-1">
                            <Button
                                type="submit"
                                disabled={infoForm.processing}
                                className="h-10 bg-stone-900 text-white hover:bg-stone-800"
                            >
                                <Save className="h-4 w-4" />
                                <span>{infoForm.processing ? 'Menyimpan...' : 'Simpan Profil'}</span>
                            </Button>
                            {infoForm.recentlySuccessful && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Tersimpan
                                </span>
                            )}
                        </div>
                    </form>

                    <form onSubmit={handleUpdatePassword} className="space-y-4">
                        <div>
                            <h3 className="font-heading text-lg font-semibold text-stone-900">
                                Ubah Kata Sandi
                            </h3>
                            <p className="text-xs text-stone-500">
                                Gunakan minimal 8 karakter untuk menjaga keamanan akun History Maker Anda.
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
                                className="h-10 bg-white"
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
                                className="h-10 bg-white"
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
                                className="h-10 bg-white"
                            />
                            <InputError message={passwordForm.errors.password_confirmation} />
                        </div>

                        <Button
                            type="submit"
                            disabled={passwordForm.processing}
                            className="h-10 bg-stone-900 text-white hover:bg-stone-800"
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
