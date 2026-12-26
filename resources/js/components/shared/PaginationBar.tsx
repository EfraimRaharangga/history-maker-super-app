import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';

import type { PaginationMeta } from '@/types';

interface PaginationBarProps {
    pagination?: PaginationMeta | null;
    label?: string;
}

export function PaginationBar({
    pagination,
    label = 'item',
}: PaginationBarProps): React.ReactElement | null {
    if (!pagination || pagination.last_page <= 1) {
        return null;
    }

    return (
        <nav
            aria-label="Navigasi halaman"
            className="flex flex-col gap-3 border-t border-border/80 pt-5 sm:flex-row sm:items-center sm:justify-between"
        >
            <p className="font-mono text-xs tabular-nums text-muted-foreground">
                Menampilkan {pagination.from ?? 0}&ndash;{pagination.to ?? 0} dari{' '}
                {pagination.total} {label} (Hal. {pagination.current_page}/{pagination.last_page})
            </p>

            <div className="flex items-center gap-2">
                {pagination.prev_page_url ? (
                    <Link
                        href={pagination.prev_page_url}
                        preserveScroll
                        preserveState
                        className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-medium text-ink transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:h-9 sm:flex-none"
                    >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Sebelumnya</span>
                    </Link>
                ) : (
                    <span
                        aria-disabled="true"
                        className="inline-flex h-11 flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-secondary/50 px-4 text-xs font-medium text-muted-foreground/70 sm:h-9 sm:flex-none"
                    >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Sebelumnya</span>
                    </span>
                )}

                {pagination.next_page_url ? (
                    <Link
                        href={pagination.next_page_url}
                        preserveScroll
                        preserveState
                        className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-medium text-ink transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:h-9 sm:flex-none"
                    >
                        <span>Berikutnya</span>
                        <ChevronRight className="h-4 w-4" />
                    </Link>
                ) : (
                    <span
                        aria-disabled="true"
                        className="inline-flex h-11 flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-lg border border-border/60 bg-secondary/50 px-4 text-xs font-medium text-muted-foreground/70 sm:h-9 sm:flex-none"
                    >
                        <span>Berikutnya</span>
                        <ChevronRight className="h-4 w-4" />
                    </span>
                )}
            </div>
        </nav>
    );
}
