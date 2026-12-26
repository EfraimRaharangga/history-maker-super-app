import { Head } from '@inertiajs/react';
import { Compass, HeartHandshake, Users } from 'lucide-react';
import * as React from 'react';

import { PageHeader } from '@/components/shared/PageHeader';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';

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
                    className="inline-flex cursor-help items-center rounded border-b-2 border-dashed border-primary px-1 text-primary transition-colors duration-150 hover:bg-lavender/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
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
                    <p className="font-semibold text-primary">{heading}</p>
                    {items.map((item, idx) => (
                        <div
                            key={item.title}
                            className={
                                idx > 0 ? 'border-t border-dashed border-border pt-2' : undefined
                            }
                        >
                            <p className="font-semibold text-ink">{item.title}</p>
                            <p className="mt-0.5 leading-relaxed text-muted-foreground">
                                {item.description}
                            </p>
                        </div>
                    ))}
                </div>
            </TooltipContent>
        </Tooltip>
    );
}

export default function VisionMissionIndex(): React.ReactElement {
    return (
        <AuthenticatedLayout contextLabel="Visi & Misi">
            <Head title="Visi & Misi" />

            <div className="space-y-10">
                <PageHeader
                    eyebrow="History Maker · Semarang"
                    title="Visi & Misi"
                    description="Panggilan dan arah bersama keluarga rohani History Maker"
                />

                {/* 1. Interactive Vision Statement */}
                <section className="rounded-xl border border-lavender/60 bg-accent p-6 sm:p-8">
                    <div className="inline-flex items-center gap-2 text-xs font-medium text-primary">
                        <Compass className="h-4 w-4" />
                        <span>Visi Komunitas</span>
                    </div>

                    <TooltipProvider delayDuration={150}>
                        <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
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

                    <p className="mt-3 text-xs text-accent-foreground/80">
                        Ketuk kata bergaris bawah untuk melihat maknanya secara ringkas.
                    </p>
                </section>

                {/* 2. Three Mission Pillars */}
                <section className="space-y-4">
                    <div>
                        <h2 className="font-heading text-lg font-semibold text-ink">
                            3 Pilar Misi History Maker
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Langkah nyata yang kita hidupi bersama di setiap pertemuan Rayon FC
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {HISTORY_MAKER_MISSIONS.map((mission, idx) => (
                            <article
                                key={mission.title}
                                className="flex flex-col gap-2 rounded-xl bg-secondary/85 p-5"
                            >
                                <span className="font-mono text-xs font-medium tabular-nums text-primary">
                                    0{idx + 1}
                                </span>
                                <h3 className="font-heading text-base font-semibold text-ink">
                                    {mission.title}
                                </h3>
                                <p className="text-sm leading-relaxed text-foreground">
                                    {mission.description}
                                </p>
                            </article>
                        ))}
                    </div>
                </section>

                {/* 3. Readable Breakdown (Mobile-Friendly Companion to Tooltips) */}
                <section className="grid grid-cols-1 gap-6 border-t border-border/80 pt-8 md:grid-cols-2">
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <HeartHandshake className="h-5 w-5 text-primary" />
                            <h3 className="font-heading text-base font-semibold text-ink">
                                Makna &ldquo;Rumah&rdquo;
                            </h3>
                        </div>
                        <div className="divide-y divide-border/70 border-t border-border/70">
                            {HOME_TOOLTIP_ITEMS.map((item) => (
                                <div key={item.title} className="py-3.5">
                                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                        {item.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-primary" />
                            <h3 className="font-heading text-base font-semibold text-ink">
                                Makna &ldquo;Menjangkau&rdquo;
                            </h3>
                        </div>
                        <div className="divide-y divide-border/70 border-t border-border/70">
                            {REACH_TOOLTIP_ITEMS.map((item) => (
                                <div key={item.title} className="py-3.5">
                                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                        {item.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
