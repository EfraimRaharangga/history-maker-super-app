import { Link } from '@inertiajs/react';
import { Briefcase, CalendarPlus, ChevronRight, Plus } from 'lucide-react';
import * as React from 'react';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

export interface CreateFabOption {
    key: string;
    label: string;
    description: string;
    href: string;
    icon: 'event' | 'internal_meeting';
}

interface CreateActionFabProps {
    href?: string;
    ariaLabel?: string;
    chooserOptions?: CreateFabOption[];
}

export function CreateActionFab({
    href,
    ariaLabel = 'Buat baru',
    chooserOptions,
}: CreateActionFabProps): React.ReactElement | null {
    const [open, setOpen] = React.useState(false);

    if (chooserOptions && chooserOptions.length > 0) {
        return (
            <>
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label={ariaLabel}
                    className="fixed right-4 bottom-20 z-40 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md transition-colors duration-150 hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none md:right-6 md:bottom-6"
                >
                    <Plus className="h-6 w-6" aria-hidden="true" />
                </button>

                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogContent mobileSheet className="sm:max-w-sm">
                        <DialogHeader className="text-left">
                            <DialogTitle>Buat Jadwal Baru</DialogTitle>
                            <DialogDescription>
                                Pilih jenis jadwal yang ingin Anda buat.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="divide-y divide-border/80 pt-1">
                            {chooserOptions.map((opt) => {
                                const Icon = opt.icon === 'event' ? CalendarPlus : Briefcase;
                                return (
                                    <Link
                                        key={opt.key}
                                        href={opt.href}
                                        onClick={() => setOpen(false)}
                                        className="flex min-h-16 items-center justify-between gap-3 py-3 transition-colors duration-150 hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                                                <Icon className="h-5 w-5" aria-hidden="true" />
                                            </span>
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-ink">
                                                    {opt.label}
                                                </div>
                                                <div className="truncate text-xs text-muted-foreground">
                                                    {opt.description}
                                                </div>
                                            </div>
                                        </div>
                                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                                    </Link>
                                );
                            })}
                        </div>
                    </DialogContent>
                </Dialog>
            </>
        );
    }

    if (!href) {
        return null;
    }

    return (
        <Link
            href={href}
            aria-label={ariaLabel}
            className="fixed right-4 bottom-20 z-40 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md transition-colors duration-150 hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none md:right-6 md:bottom-6"
        >
            <Plus className="h-6 w-6" aria-hidden="true" />
        </Link>
    );
}
