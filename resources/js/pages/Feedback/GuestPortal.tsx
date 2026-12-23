import { Head, Link, useForm } from '@inertiajs/react';
import { CheckCircle2, HeartHandshake, KeyRound, ShieldCheck } from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FeedbackChoiceOption } from '@/types';

interface GuestPortalProps {
    initialPin: string;
    verifiedEvent: {
        id: string;
        title: string;
        family_care_name: string;
        event_type_name: string;
        event_date_formatted: string;
        pin: string;
    } | null;
    pinError?: string | null;
    wordOptions: FeedbackChoiceOption[];
    atmosphereOptions: FeedbackChoiceOption[];
    submitted: boolean;
}

export default function GuestPortal({
    initialPin,
    verifiedEvent,
    pinError,
    wordOptions = [],
    atmosphereOptions = [],
    submitted,
}: GuestPortalProps): React.ReactElement {
    const pinForm = useForm({ pin: initialPin ?? '' });
    const fbForm = useForm({
        pin: verifiedEvent?.pin ?? '',
        word_understanding: '',
        word_explanation: '',
        atmosphere_feeling: '',
        atmosphere_explanation: '',
        suggestion_critique: '',
        needs_prayer_care: false,
        prayer_request: '',
        contact_name: '',
        contact_info: '',
    });

    const selectedWord = React.useMemo(
        () => wordOptions.find((o) => o.value === fbForm.data.word_understanding) ?? null,
        [wordOptions, fbForm.data.word_understanding],
    );

    const selectedAtmosphere = React.useMemo(
        () => atmosphereOptions.find((o) => o.value === fbForm.data.atmosphere_feeling) ?? null,
        [atmosphereOptions, fbForm.data.atmosphere_feeling],
    );

    const handleVerify = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        pinForm.post(route('feedback.verify-pin'));
    };

    const handleSubmitFeedback = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        fbForm.post(route('feedback.store'));
    };

    return (
        <div className="min-h-dvh bg-[#FCFCFA] px-5 py-8 text-stone-800">
            <Head title="Feedback Anonim" />

            <div className="mx-auto max-w-lg space-y-8">
                <header className="flex items-center justify-between border-b border-stone-200/80 pb-4">
                    <div className="flex items-center gap-2.5">
                        <img
                            src="/img/logoHM.png"
                            alt="History Maker"
                            className="h-8 w-8 object-contain"
                        />
                        <div>
                            <div className="font-heading text-sm font-semibold text-stone-900">
                                Portal Feedback Anonim
                            </div>
                            <div className="text-[11px] text-stone-400">
                                History Maker · Family Care
                            </div>
                        </div>
                    </div>
                    <Link
                        href={route('login')}
                        className="text-xs text-stone-500 hover:text-stone-900"
                    >
                        Masuk
                    </Link>
                </header>

                {submitted ? (
                    <div className="space-y-4 rounded-lg bg-emerald-50/80 p-6 text-center">
                        <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
                        <h1 className="font-heading text-lg font-semibold text-stone-900">
                            Terima Kasih atas Masukanmu
                        </h1>
                        <p className="text-sm leading-relaxed text-stone-600">
                            Feedback kamu telah diterima secara <strong>100% anonim</strong> tanpa
                            menyimpan identitas akun, alamat IP, maupun info perangkat.
                        </p>
                        <Link href={route('feedback.index')}>
                            <Button type="button" variant="outline" className="mt-2 bg-white">
                                Isi untuk Sesi Lain
                            </Button>
                        </Link>
                    </div>
                ) : !verifiedEvent ? (
                    <form onSubmit={handleVerify} className="space-y-5">
                        <div className="space-y-1.5">
                            <h1 className="font-heading text-2xl font-semibold text-stone-900">
                                Masukkan PIN 4-Digit
                            </h1>
                            <p className="text-sm text-stone-500">
                                Minta kode PIN 4 angka dari Leader Rayon FC untuk membuka lembar
                                masukan pertemuan.
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="pin-input">Kode PIN Sesi</Label>
                            <Input
                                id="pin-input"
                                inputMode="numeric"
                                maxLength={4}
                                required
                                autoFocus
                                value={pinForm.data.pin}
                                onChange={(e) =>
                                    pinForm.setData(
                                        'pin',
                                        e.target.value.replace(/\D/g, '').slice(0, 4),
                                    )
                                }
                                placeholder="0000"
                                className="h-14 bg-white text-center font-mono text-2xl font-bold tracking-[0.4em]"
                            />
                            <InputError message={pinForm.errors.pin || pinError || undefined} />
                        </div>

                        <Button
                            type="submit"
                            disabled={pinForm.processing}
                            className="h-11 w-full bg-stone-900 text-white hover:bg-stone-800"
                        >
                            <KeyRound className="h-4 w-4" />
                            <span>Verifikasi PIN</span>
                        </Button>

                        <p className="flex items-start gap-2 rounded-lg bg-stone-100/80 p-3.5 text-xs text-stone-500">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                            <span>
                                Sistem ini dirancang 100% anonim: kami tidak menyimpan nama akun,
                                alamat IP, maupun info browser Anda.
                            </span>
                        </p>
                    </form>
                ) : (
                    <form onSubmit={handleSubmitFeedback} className="space-y-7">
                        <div className="rounded-lg bg-stone-100/80 p-4">
                            <p className="font-mono text-[11px] text-indigo-700 uppercase">
                                {verifiedEvent.family_care_name} · {verifiedEvent.event_type_name}
                            </p>
                            <h1 className="mt-1 font-heading text-lg font-semibold text-stone-900">
                                {verifiedEvent.title}
                            </h1>
                            <p className="mt-0.5 font-mono text-xs text-stone-500">
                                {verifiedEvent.event_date_formatted}
                            </p>
                        </div>

                        {/* Section 1: Firman & Pengajaran */}
                        <section className="space-y-3">
                            <div className="space-y-0.5">
                                <Label className="text-sm font-semibold text-stone-900">
                                    1. Firman &amp; Pengajaran
                                </Label>
                                <p className="text-xs text-stone-500">
                                    Seberapa paham kamu dengan firman yang dibagikan hari ini?
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {wordOptions.map((opt) => {
                                    const active = fbForm.data.word_understanding === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() =>
                                                fbForm.setData('word_understanding', opt.value)
                                            }
                                            className={`min-h-12 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors sm:text-sm ${
                                                active
                                                    ? 'border-indigo-600 bg-indigo-600 text-white'
                                                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>
                            <InputError message={fbForm.errors.word_understanding} />

                            {selectedWord && (
                                <div className="space-y-1.5 pt-1">
                                    <Label
                                        htmlFor="fb-word-exp"
                                        className="text-xs font-medium text-stone-700"
                                    >
                                        {selectedWord.prompt}
                                    </Label>
                                    <textarea
                                        id="fb-word-exp"
                                        rows={3}
                                        required
                                        value={fbForm.data.word_explanation}
                                        onChange={(e) =>
                                            fbForm.setData('word_explanation', e.target.value)
                                        }
                                        placeholder="Tulis jawabanmu secara singkat dan jujur..."
                                        className="w-full rounded-md border border-stone-200 bg-white px-3 py-2.5 text-base focus:outline-none sm:text-sm"
                                    />
                                    <InputError message={fbForm.errors.word_explanation} />
                                </div>
                            )}
                        </section>

                        {/* Section 2: Apa yang kamu rasakan? */}
                        <section className="space-y-3 border-t border-stone-200/80 pt-6">
                            <div className="space-y-0.5">
                                <Label className="text-sm font-semibold text-stone-900">
                                    2. Apa yang kamu rasakan?
                                </Label>
                                <p className="text-xs text-stone-500">
                                    Bagaimana suasana dan penerimaan yang kamu rasakan selama FC?
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {atmosphereOptions.map((opt) => {
                                    const active = fbForm.data.atmosphere_feeling === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() =>
                                                fbForm.setData('atmosphere_feeling', opt.value)
                                            }
                                            className={`min-h-12 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors sm:text-sm ${
                                                active
                                                    ? 'border-indigo-600 bg-indigo-600 text-white'
                                                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>
                            <InputError message={fbForm.errors.atmosphere_feeling} />

                            {selectedAtmosphere && (
                                <div className="space-y-1.5 pt-1">
                                    <Label
                                        htmlFor="fb-atmo-exp"
                                        className="text-xs font-medium text-stone-700"
                                    >
                                        {selectedAtmosphere.prompt}
                                    </Label>
                                    <textarea
                                        id="fb-atmo-exp"
                                        rows={3}
                                        required
                                        value={fbForm.data.atmosphere_explanation}
                                        onChange={(e) =>
                                            fbForm.setData('atmosphere_explanation', e.target.value)
                                        }
                                        placeholder="Ceritakan pengalamanmu selama pertemuan..."
                                        className="w-full rounded-md border border-stone-200 bg-white px-3 py-2.5 text-base focus:outline-none sm:text-sm"
                                    />
                                    <InputError message={fbForm.errors.atmosphere_explanation} />
                                </div>
                            )}
                        </section>

                        {/* Section 3: Saran & Kritik (Optional) */}
                        <section className="space-y-2 border-t border-stone-200/80 pt-6">
                            <Label
                                htmlFor="fb-critique"
                                className="text-sm font-semibold text-stone-900"
                            >
                                3. Saran &amp; Kritik (Opsional)
                            </Label>
                            <textarea
                                id="fb-critique"
                                rows={3}
                                value={fbForm.data.suggestion_critique}
                                onChange={(e) =>
                                    fbForm.setData('suggestion_critique', e.target.value)
                                }
                                placeholder="Tuliskan dengan jujur ya, jangan takut memberi kritik. Identitasmu 100% dirahasiakan dan masukanmu sangat membantu FC ini bertumbuh."
                                className="w-full rounded-md border border-stone-200 bg-white px-3 py-2.5 text-base focus:outline-none sm:text-sm"
                            />
                            <InputError message={fbForm.errors.suggestion_critique} />
                        </section>

                        {/* Section 4: Butuh Dukungan Doa */}
                        <section className="space-y-3 rounded-lg bg-indigo-50/70 p-4">
                            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-indigo-900">
                                <Checkbox
                                    checked={fbForm.data.needs_prayer_care}
                                    onCheckedChange={(checked) =>
                                        fbForm.setData('needs_prayer_care', Boolean(checked))
                                    }
                                />
                                <span className="inline-flex items-center gap-1.5">
                                    <HeartHandshake className="h-4 w-4 text-indigo-600" />
                                    <span>Saya butuh dukungan doa / sapaan personal</span>
                                </span>
                            </label>

                            {fbForm.data.needs_prayer_care && (
                                <div className="space-y-3 pt-1">
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="fb-prayer"
                                            className="text-xs font-medium text-indigo-950"
                                        >
                                            Apa yang perlu kami doakan?
                                        </Label>
                                        <textarea
                                            id="fb-prayer"
                                            rows={3}
                                            required
                                            value={fbForm.data.prayer_request}
                                            onChange={(e) =>
                                                fbForm.setData('prayer_request', e.target.value)
                                            }
                                            placeholder="Bagikan pokok doamu agar tim Leader dapat mendoakanmu..."
                                            className="w-full rounded-md border border-indigo-200 bg-white px-3 py-2 text-base focus:outline-none sm:text-sm"
                                        />
                                        <InputError message={fbForm.errors.prayer_request} />
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <Input
                                            value={fbForm.data.contact_name}
                                            onChange={(e) =>
                                                fbForm.setData('contact_name', e.target.value)
                                            }
                                            placeholder="Nama panggilan (opsional)"
                                            className="bg-white text-base sm:text-sm"
                                        />
                                        <Input
                                            value={fbForm.data.contact_info}
                                            onChange={(e) =>
                                                fbForm.setData('contact_info', e.target.value)
                                            }
                                            placeholder="No. WA / IG (opsional)"
                                            className="bg-white text-base sm:text-sm"
                                        />
                                    </div>
                                </div>
                            )}
                        </section>

                        <Button
                            type="submit"
                            disabled={fbForm.processing}
                            className="h-11 w-full bg-stone-900 text-white hover:bg-stone-800"
                        >
                            {fbForm.processing ? 'Mengirim...' : 'Kirim Feedback Anonim'}
                        </Button>
                    </form>
                )}
            </div>
        </div>
    );
}
