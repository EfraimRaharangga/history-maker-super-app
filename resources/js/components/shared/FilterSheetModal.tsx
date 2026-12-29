import { SlidersHorizontal, X } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export interface FilterChip {
    key: string;
    label: string;
    onRemove: () => void;
}

interface FilterTriggerButtonProps {
    activeCount: number;
    onClick: () => void;
    label?: string;
    ariaLabel?: string;
    className?: string;
}

export function FilterTriggerButton({
    activeCount,
    onClick,
    label = 'Filter',
    ariaLabel = 'Buka filter',
    className,
}: FilterTriggerButtonProps): React.ReactElement {
    return (
        <Button
            type="button"
            variant="outline"
            onClick={onClick}
            aria-label={ariaLabel}
            className={cn(
                'relative h-11 shrink-0 gap-2 rounded-lg bg-card px-3.5 text-sm font-medium text-ink hover:bg-secondary sm:h-10',
                activeCount > 0 && 'border-primary/50 bg-accent/35 text-primary hover:bg-accent/55',
                className,
            )}
        >
            <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
            {activeCount > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                    <span>{activeCount}</span>
                </span>
            )}
        </Button>
    );
}

interface ActiveFilterChipsProps {
    chips: FilterChip[];
    onResetAll?: () => void;
    className?: string;
}

export function ActiveFilterChips({
    chips,
    onResetAll,
    className,
}: ActiveFilterChipsProps): React.ReactElement | null {
    if (chips.length === 0) {
        return null;
    }

    return (
        <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
            {chips.map((chip) => (
                <span
                    key={chip.key}
                    className="inline-flex min-h-8 items-center gap-1 rounded-full bg-accent/60 py-1 pr-1.5 pl-3 text-xs font-medium text-ink"
                >
                    <span className="max-w-48 truncate">{chip.label}</span>
                    <button
                        type="button"
                        onClick={chip.onRemove}
                        aria-label={`Hapus filter ${chip.label}`}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-card hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                </span>
            ))}

            {onResetAll && chips.length > 1 && (
                <button
                    type="button"
                    onClick={onResetAll}
                    className="inline-flex min-h-8 items-center rounded-full px-2 text-xs font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    Reset filter
                </button>
            )}
        </div>
    );
}

interface FilterSheetModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    onReset: () => void;
    onApply: () => void;
    resetLabel?: string;
    applyLabel?: string;
    children: React.ReactNode;
}

export function FilterSheetModal({
    open,
    onOpenChange,
    title,
    description,
    onReset,
    onApply,
    resetLabel = 'Reset filter',
    applyLabel = 'Terapkan',
    children,
}: FilterSheetModalProps): React.ReactElement {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent mobileSheet className="sm:max-w-md">
                <DialogHeader className="text-left">
                    <DialogTitle>{title}</DialogTitle>
                    {description && <DialogDescription>{description}</DialogDescription>}
                </DialogHeader>

                <div className="space-y-4">{children}</div>

                <DialogFooter className="flex-row gap-2 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onReset}
                        className="h-11 flex-1 rounded-lg bg-card sm:h-10"
                    >
                        {resetLabel}
                    </Button>
                    <Button
                        type="button"
                        onClick={onApply}
                        className="h-11 flex-1 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:h-10"
                    >
                        {applyLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
