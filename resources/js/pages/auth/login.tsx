import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Eye, EyeOff, KeyRound, MessageSquareHeart } from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface LoginProps {
    status?: string | null;
}

export default function Login({ status }: LoginProps): React.ReactElement {
    const [showPassword, setShowPassword] = React.useState(false);

    const form = useForm({
        identifier: '',
        password: '',
        remember: true,
    });

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        form.post(route('login.store'), {
            onFinish: () => form.reset('password'),
        });
    };

    return (
        <div className="flex min-h-dvh flex-col justify-between bg-background px-5 py-8 text-foreground sm:px-8">
            <Head title="Masuk" />

            <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
                <div className="mb-8 space-y-3">
                    <div className="flex items-center gap-3">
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
                                History Maker Super App
                            </h1>
                        </div>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        Masuk dengan nomor HP/WhatsApp atau ID Anggota Anda
                    </p>
                </div>

                {status && (
                    <div role="status" className="mb-5 rounded-xl bg-emerald-50/90 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                        {status}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                        <Label htmlFor="identifier" className="text-xs font-medium text-foreground">
                            No. HP / WhatsApp atau ID Anggota
                        </Label>
                        <Input
                            id="identifier"
                            type="text"
                            autoFocus
                            autoComplete="username"
                            required
                            value={form.data.identifier}
                            onChange={(e) => form.setData('identifier', e.target.value)}
                            placeholder="081234567890 atau HM-LR-01"
                            className="h-11 rounded-lg bg-card text-base sm:text-sm"
                        />
                        <InputError message={form.errors.identifier} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="password" className="text-xs font-medium text-foreground">
                            Kata Sandi
                        </Label>
                        <div className="relative">
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                required
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                placeholder="Kata sandi"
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

                    <div className="flex items-center justify-between pt-1">
                        <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-xs text-muted-foreground">
                            <Checkbox
                                checked={form.data.remember}
                                onCheckedChange={(checked) => form.setData('remember', Boolean(checked))}
                            />
                            <span>Tetap masuk di perangkat ini</span>
                        </label>
                    </div>

                    <Button
                        type="submit"
                        disabled={form.processing}
                        className="h-11 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
                    >
                        <KeyRound className="h-4 w-4" />
                        <span>{form.processing ? 'Memverifikasi...' : 'Masuk ke Aplikasi'}</span>
                    </Button>
                </form>

                <div className="mt-8 space-y-3 border-t border-border/80 pt-5">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        Lupa kata sandi? Hubungi <strong>Leader Rayon FC</strong>, <strong>Leader Wilayah FC</strong>, atau <strong>Head Depart FC</strong> untuk reset kata sandi.
                    </p>

                    <Link
                        href={route('feedback.index')}
                        className="flex min-h-12 items-center justify-between rounded-xl bg-secondary px-4 py-3 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-accent/70"
                    >
                        <span className="inline-flex items-center gap-2.5">
                            <MessageSquareHeart className="h-4 w-4 shrink-0 text-primary" />
                            <span>Isi Feedback Anonim</span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                </div>
            </main>

            <footer className="mx-auto mt-8 w-full max-w-sm text-center text-xs text-muted-foreground">
                Menjadi rumah yang menjangkau generasi · History Maker
            </footer>
        </div>
    );
}
