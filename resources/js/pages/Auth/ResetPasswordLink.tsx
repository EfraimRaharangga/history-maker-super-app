import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    Clock,
    Eye,
    EyeOff,
    KeyRound,
    LogOut,
} from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ResetPasswordLinkProps {
    state: 'valid' | 'invalid' | 'authenticated_conflict';
    reason?: 'expired' | 'used' | 'invalid';
    token?: string;
    currentUserName?: string;
    account?: {
        name: string;
        member_code: string;
        phone: string | null;
        role_label: string;
        rayon_name: string | null;
        wilayah_name: string | null;
        expires_at_formatted: string;
    };
}

export default function ResetPasswordLink({
    state,
    reason = 'invalid',
    token = '',
    currentUserName,
    account,
}: ResetPasswordLinkProps): React.ReactElement {
    const [showPassword, setShowPassword] = React.useState(false);
    const [showConfirm, setShowConfirm] = React.useState(false);

    const form = useForm({
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        form.post(route('password-reset.store', { token }), {
            onFinish: () => form.reset('password', 'password_confirmation'),
        });
    };

    const handleLogoutToContinue = (): void => {
        router.post(route('password-reset.logout', { token }));
    };

    const contextName =
        account?.rayon_name ?? account?.wilayah_name ?? 'History Maker';

    const invalidTitle =
        reason === 'expired'
            ? 'Link Reset Kedaluwarsa'
            : reason === 'used'
              ? 'Link Reset Sudah Digunakan'
              : 'Link Reset Tidak Valid';

    const invalidDescription =
        reason === 'expired'
            ? 'Masa berlaku tautan reset kata sandi (1 jam) telah berakhir. Silakan hubungi Leader Rayon FC, Leader Wilayah FC, atau Head Depart FC Anda untuk meminta tautan reset baru.'
            : reason === 'used'
              ? 'Tautan reset ini sudah pernah digunakan. Jika Anda sudah mengatur kata sandi baru, silakan masuk melalui halaman login.'
              : 'Tautan reset kata sandi tidak ditemukan atau sudah tidak berlaku. Silakan hubungi Leader Rayon FC, Leader Wilayah FC, atau Head Depart FC Anda untuk membuat tautan baru.';

    return (
        <div className="flex min-h-dvh flex-col justify-between bg-background px-5 py-8 text-foreground sm:px-8">
            <Head title="Reset Kata Sandi" />

            <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
                <div className="mb-7 flex items-center gap-3">
                    <img
                        src="/img/logoHM.png"
                        alt="History Maker"
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded-lg object-contain"
                    />
                    <div>
                        <p className="text-xs font-medium text-primary">
                            History Maker · Semarang
                        </p>
                        <h1 className="font-heading text-xl font-semibold text-ink">
                            Reset Kata Sandi
                        </h1>
                    </div>
                </div>

                {state === 'authenticated_conflict' && (
                    <section className="space-y-5 rounded-xl bg-secondary/80 p-5 sm:p-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                            <div className="space-y-1.5">
                                <h2 className="font-heading text-base font-semibold text-ink">
                                    Anda sedang masuk ke akun lain
                                </h2>
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    Anda sedang masuk sebagai{' '}
                                    <strong className="text-ink">{currentUserName ?? 'pengguna'}</strong>.
                                    Keluar terlebih dahulu untuk membuka link reset kata sandi ini,
                                    atau buka link di perangkat milik pemilik akun.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2.5 sm:flex-row">
                            <Button
                                type="button"
                                onClick={handleLogoutToContinue}
                                className="h-11 flex-1 rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
                            >
                                <LogOut className="h-4 w-4" aria-hidden="true" />
                                <span>Keluar &amp; Lanjutkan Reset</span>
                            </Button>
                            <Button asChild variant="outline" className="h-11 rounded-lg text-sm">
                                <Link href={route('home')}>Kembali</Link>
                            </Button>
                        </div>
                    </section>
                )}

                {state === 'invalid' && (
                    <section className="space-y-5 rounded-xl bg-secondary/80 p-5 sm:p-6">
                        <div className="flex items-start gap-3">
                            {reason === 'expired' ? (
                                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                            ) : reason === 'used' ? (
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                            ) : (
                                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
                            )}
                            <div className="space-y-1.5">
                                <h2 className="font-heading text-base font-semibold text-ink">
                                    {invalidTitle}
                                </h2>
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    {invalidDescription}
                                </p>
                            </div>
                        </div>

                        <Button asChild className="h-11 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90">
                            <Link href={route('login')}>
                                <span>Ke Halaman Masuk</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </Button>
                    </section>
                )}

                {state === 'valid' && account && (
                    <div className="space-y-6">
                        <section className="space-y-2 border-b border-border/80 pb-5">
                            <h2 className="font-heading text-lg font-semibold leading-snug text-ink">
                                Atur ulang kata sandi untuk {account.name}
                            </h2>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                Buat kata sandi baru untuk akun {contextName} Anda. Setelah
                                disimpan, semua sesi di perangkat lain akan otomatis dikeluarkan.
                            </p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
                                <span className="font-medium text-primary">{account.role_label}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{account.member_code}</span>
                                {account.phone && (
                                    <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-mono tabular-nums">{account.phone}</span>
                                    </>
                                )}
                            </div>
                        </section>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="rst-password" className="text-xs font-medium text-foreground">
                                    Kata Sandi Baru (Min. 8 karakter)
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="rst-password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoFocus
                                        autoComplete="new-password"
                                        required
                                        minLength={8}
                                        value={form.data.password}
                                        onChange={(e) => form.setData('password', e.target.value)}
                                        placeholder="Buat kata sandi baru"
                                        className="h-11 rounded-lg bg-card pr-11 text-base sm:text-sm"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                        aria-pressed={showPassword}
                                        className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-lg text-muted-foreground transition-colors duration-150 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                                        ) : (
                                            <Eye className="h-4 w-4" aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                                <InputError message={form.errors.password} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="rst-password-confirm" className="text-xs font-medium text-foreground">
                                    Konfirmasi Kata Sandi Baru
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="rst-password-confirm"
                                        type={showConfirm ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        required
                                        minLength={8}
                                        value={form.data.password_confirmation}
                                        onChange={(e) =>
                                            form.setData('password_confirmation', e.target.value)
                                        }
                                        placeholder="Ulangi kata sandi baru"
                                        className="h-11 rounded-lg bg-card pr-11 text-base sm:text-sm"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirm((prev) => !prev)}
                                        aria-label={showConfirm ? 'Sembunyikan konfirmasi kata sandi' : 'Lihat konfirmasi kata sandi'}
                                        aria-pressed={showConfirm}
                                        className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-lg text-muted-foreground transition-colors duration-150 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        {showConfirm ? (
                                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                                        ) : (
                                            <Eye className="h-4 w-4" aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                                <InputError message={form.errors.password_confirmation} />
                            </div>

                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="mt-2 h-11 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
                            >
                                <KeyRound className="h-4 w-4" aria-hidden="true" />
                                <span>
                                    {form.processing ? 'Menyimpan...' : 'Simpan Kata Sandi & Masuk'}
                                </span>
                            </Button>

                            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>Tautan berlaku hingga {account.expires_at_formatted}</span>
                            </p>
                        </form>
                    </div>
                )}
            </main>

            <footer className="mx-auto mt-8 w-full max-w-md text-center text-xs text-muted-foreground">
                Menjadi rumah yang menjangkau generasi · History Maker
            </footer>
        </div>
    );
}
