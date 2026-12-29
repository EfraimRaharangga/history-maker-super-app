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

    React.useEffect(() => {
        if (verifiedEvent?.pin) {
            fbForm.setData('pin', verifiedEvent.pin);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [verifiedEvent?.pin]);

    const handleVerify = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        pinForm.post(route('feedback.verify-pin'));
    };

    const handleSubmitFeedback = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        fbForm.post(route('feedback.store'));
    };

    return (
        <div className="min-h-dvh bg-background px-5 py-8 text-foreground">
            <Head title="Feedback Anonim" />

            <main className="mx-auto max-w-lg space-y-8">
                <header className="flex items-center justify-between border-b border-border/80 pb-4">
                    <div className="flex items-center gap-2.5">
                        <img
                            src="/img/logoHM.png"
                            alt="History Maker"
                            width={32}
                            height={32}
                            className="h-8 w-8 object-contain"
                        />
                        <div>
                            <div className="font-heading text-sm font-semibold text-ink">
                                Portal Feedback Anonim
                            </div>
                            <div className="text-xs text-muted-foreground">
                                History Maker · Family Care
                            </div>
                        </div>
                    </div>
                    <Link
                        href={route('login')}
                        className="inline-flex min-h-11 items-center px-2 text-sm text-muted-foreground hover:text-primary"
                    >
                        Masuk
                    </Link>
                </header>

                {submitted ? (
                    <div className="space-y-4 rounded-xl bg-emerald-50/80 p-6 text-center dark:bg-emerald-950/60">
                        <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700 dark:text-emerald-400" />
                        <h1 className="font-heading text-lg font-semibold text-ink">
                            Terima Kasih atas Masukanmu
                        </h1>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            Feedback kamu telah diterima secara <strong>100% anonim</strong> tanpa
                            menyimpan identitas akun, alamat IP, maupun info perangkat.
                        </p>
                        <Button asChild variant="outline" className="mt-2 bg-card">
                            <Link href={route('feedback.index')}>Isi untuk Sesi Lain</Link>
                        </Button>
                    </div>
                ) : !verifiedEvent ? (
                    <form onSubmit={handleVerify} className="space-y-5">
                        <div className="space-y-1.5">
                            <h1 className="font-heading text-2xl font-semibold text-ink">
                                Masukkan PIN Sesi
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Minta kode PIN dari Leader Rayon FC untuk membuka lembar masukan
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
                                className="h-14 rounded-lg bg-card text-center font-mono text-2xl font-semibold tabular-nums tracking-[0.4em] text-ink"
                            />
                            <InputError message={pinForm.errors.pin || pinError || undefined} />
                        </div>

                        <Button
                            type="submit"
                            disabled={pinForm.processing}
                            className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            <KeyRound className="h-4 w-4" />
                            <span>Verifikasi PIN</span>
                        </Button>

                        <p className="flex items-start gap-2.5 rounded-xl bg-secondary p-4 text-xs text-muted-foreground">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <span>
                                Sistem ini dirancang 100% anonim: kami tidak menyimpan nama akun,
                                alamat IP, maupun info browser Anda.
                            </span>
                        </p>
                    </form>
                ) : (
                    <form onSubmit={handleSubmitFeedback} className="space-y-7">
                        <div className="rounded-xl bg-secondary p-4">
                            <p className="text-xs font-medium text-primary">
                                {verifiedEvent.family_care_name} · {verifiedEvent.event_type_name}
                            </p>
                            <h1 className="mt-1 font-heading text-lg font-semibold text-ink">
                                {verifiedEvent.title}
                            </h1>
                            <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                                {verifiedEvent.event_date_formatted}
                            </p>
                        </div>

                        {/* Section 1: Firman & Pengajaran */}
                        <section className="space-y-3">
                            <div className="space-y-0.5">
                                <Label className="text-sm font-semibold text-ink">
                                    1. Firman &amp; Pengajaran
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                    Seberapa paham kamu dengan firman yang dibagikan hari ini?
                                </p>
                            </div>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {wordOptions.map((opt) => {
                                    const active = fbForm.data.word_understanding === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() =>
                                                fbForm.setData('word_understanding', opt.value)
                                            }
                                            className={`min-h-12 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors duration-150 ${
                                                active
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-border bg-card text-foreground hover:border-lavender hover:bg-secondary'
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
                                        className="text-xs font-medium text-foreground"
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
                                        placeholder="Tulis jawabanmu secara singkat"
                                        className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                                    />
                                    <InputError message={fbForm.errors.word_explanation} />
                                </div>
                            )}
                        </section>

                        {/* Section 2: Apa yang kamu rasakan? */}
                        <section className="space-y-3 border-t border-border/80 pt-6">
                            <div className="space-y-0.5">
                                <Label className="text-sm font-semibold text-ink">
                                    2. Apa yang kamu rasakan?
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                    Bagaimana suasana dan penerimaan yang kamu rasakan selama FC?
                                </p>
                            </div>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {atmosphereOptions.map((opt) => {
                                    const active = fbForm.data.atmosphere_feeling === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() =>
                                                fbForm.setData('atmosphere_feeling', opt.value)
                                            }
                                            className={`min-h-12 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors duration-150 ${
                                                active
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-border bg-card text-foreground hover:border-lavender hover:bg-secondary'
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
                                        className="text-xs font-medium text-foreground"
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
                                        placeholder="Ceritakan pengalamanmu"
                                        className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                                    />
                                    <InputError message={fbForm.errors.atmosphere_explanation} />
                                </div>
                            )}
                        </section>

                        {/* Section 3: Saran & Kritik (Optional) */}
                        <section className="space-y-2 border-t border-border/80 pt-6">
                            <Label
                                htmlFor="fb-critique"
                                className="text-sm font-semibold text-ink"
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
                                placeholder="Tuliskan saran atau kritik secara jujur"
                                className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                            />
                            <InputError message={fbForm.errors.suggestion_critique} />
                        </section>

                        {/* Section 4: Butuh Dukungan Doa */}
                        <section className="space-y-3 rounded-xl border border-lavender/60 bg-accent p-4">
                            <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-xs font-medium text-accent-foreground">
                                <Checkbox
                                    checked={fbForm.data.needs_prayer_care}
                                    onCheckedChange={(checked) =>
                                        fbForm.setData('needs_prayer_care', Boolean(checked))
                                    }
                                />
                                <span className="inline-flex items-center gap-2">
                                    <HeartHandshake className="h-4 w-4 shrink-0 text-primary" />
                                    <span>Saya butuh dukungan doa / sapaan personal</span>
                                </span>
                            </label>

                            {fbForm.data.needs_prayer_care && (
                                <div className="space-y-3 pt-1">
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor="fb-prayer"
                                            className="text-xs font-medium text-ink"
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
                                            placeholder="Bagikan pokok doamu"
                                            className="w-full rounded-lg border border-lavender bg-card px-3 py-2 text-base text-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none sm:text-sm"
                                        />
                                        <InputError message={fbForm.errors.prayer_request} />
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="fb-contact-name" className="text-xs font-medium text-ink">
                                                Nama panggilan (opsional)
                                            </Label>
                                            <Input
                                                id="fb-contact-name"
                                                value={fbForm.data.contact_name}
                                                onChange={(e) =>
                                                    fbForm.setData('contact_name', e.target.value)
                                                }
                                                placeholder="Contoh: Budi"
                                                className="bg-card text-base sm:text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="fb-contact-info" className="text-xs font-medium text-ink">
                                                No. WA / IG (opsional)
                                            </Label>
                                            <Input
                                                id="fb-contact-info"
                                                value={fbForm.data.contact_info}
                                                onChange={(e) =>
                                                    fbForm.setData('contact_info', e.target.value)
                                                }
                                                placeholder="0812xxx / @username"
                                                className="bg-card text-base sm:text-sm"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </section>

                        <InputError message={fbForm.errors.pin} />

                        <Button
                            type="submit"
                            disabled={fbForm.processing}
                            className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            {fbForm.processing ? 'Mengirim...' : 'Kirim Feedback Anonim'}
                        </Button>
                    </form>
                )}
            </main>
        </div>
    );
}
