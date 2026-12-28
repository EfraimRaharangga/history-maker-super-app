import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';

interface HorizontalShelfProps {
    title: string;
    seeAllHref: string;
    seeAllLabel?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
}

export function HorizontalShelf({
    title,
    seeAllHref,
    seeAllLabel = 'Lihat semua',
    action,
    children,
}: HorizontalShelfProps): React.ReactElement {
    const trackRef = React.useRef<HTMLDivElement | null>(null);

    const scrollByStep = (direction: -1 | 1): void => {
        trackRef.current?.scrollBy({ left: direction * 300, behavior: 'smooth' });
    };

    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <h2 className="truncate font-heading text-base font-semibold text-ink sm:text-lg">
                        {title}
                    </h2>
                    {action}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <Link
                        href={seeAllHref}
                        className="inline-flex min-h-9 items-center text-xs font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        {seeAllLabel}
                    </Link>

                    <div className="hidden items-center gap-1 md:flex">
                        <button
                            type="button"
                            onClick={() => scrollByStep(-1)}
                            aria-label={`Geser ${title} ke kiri`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => scrollByStep(1)}
                            aria-label={`Geser ${title} ke kanan`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            <div
                ref={trackRef}
                className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
            >
                {children}
            </div>
        </section>
    );
}
