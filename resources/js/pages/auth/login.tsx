import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, KeyRound, MessageSquareHeart } from 'lucide-react';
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
        <div className="flex min-h-dvh flex-col justify-between bg-[#FCFCFA] px-5 py-8 text-stone-800 sm:px-8">
            <Head title="Masuk" />

            <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
                <div className="mb-8 space-y-3">
                    <div className="flex items-center gap-3">
                        <img
                            src="/img/logoHM.png"
                            alt="History Maker"
                            className="h-10 w-10 rounded-lg object-contain"
                        />
                        <div>
                            <p className="font-mono text-[11px] font-medium tracking-wider text-stone-400 uppercase">
                                History Maker · Semarang
                            </p>
                            <h1 className="font-heading text-xl font-semibold tracking-tight text-stone-900">
                                Family Care Hub
                            </h1>
                        </div>
                    </div>
                    <p className="text-sm leading-relaxed text-stone-500">
                        Masuk menggunakan nomor HP/WhatsApp atau ID Anggota yang terdaftar di komunitas.
                    </p>
                </div>

                {status && (
                    <div className="mb-5 rounded-lg bg-emerald-50/90 px-4 py-3 text-sm font-medium text-emerald-800">
                        {status}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                        <Label htmlFor="identifier" className="text-xs font-medium text-stone-700">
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
                            placeholder="Contoh: 081234567890 atau HM-LR-01"
                            className="h-11 bg-white text-base sm:text-sm"
                        />
                        <InputError message={form.errors.identifier} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="password" className="text-xs font-medium text-stone-700">
                            Kata Sandi
                        </Label>
                        <Input
                            id="password"
                            type="password"
                            autoComplete="current-password"
                            required
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            placeholder="Masukkan kata sandi"
                            className="h-11 bg-white text-base sm:text-sm"
                        />
                        <InputError message={form.errors.password} />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-600">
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
                        className="h-11 w-full bg-stone-900 text-sm font-medium text-white hover:bg-stone-800"
                    >
                        <KeyRound className="h-4 w-4" />
                        <span>{form.processing ? 'Memverifikasi...' : 'Masuk ke Aplikasi'}</span>
                    </Button>
                </form>

                <div className="mt-8 border-t border-stone-200/80 pt-5 space-y-3">
                    <p className="text-xs leading-relaxed text-stone-500">
                        Lupa kata sandi atau belum terdaftar? Hubungi <strong>Leader Rayon FC</strong>, <strong>Leader Wilayah FC</strong>, atau <strong>Head Depart FC</strong> untuk reset kata sandi.
                    </p>

                    <Link
                        href={route('feedback.index')}
                        className="flex min-h-11 items-center justify-between rounded-lg bg-stone-100/80 px-4 py-2.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-200/70"
                    >
                        <span className="inline-flex items-center gap-2">
                            <MessageSquareHeart className="h-4 w-4 text-indigo-600" />
                            <span>Isi Feedback Anonim (PIN 4-Digit)</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
                    </Link>
                </div>
            </div>

            <footer className="mx-auto mt-8 w-full max-w-sm text-center text-[11px] text-stone-400">
                Menjadi rumah yang menjangkau generasi · History Maker
            </footer>
        </div>
    );
}
