import * as React from 'react';

interface EmptyStateProps {
    title: string;
    description?: string;
    action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps): React.ReactElement {
    return (
        <div className="rounded-xl border border-border/60 bg-secondary/80 px-5 py-10 text-center">
            <p className="font-heading text-sm font-semibold text-ink">{title}</p>
            {description && (
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                    {description}
                </p>
            )}
            {action && <div className="mt-4 flex justify-center">{action}</div>}
        </div>
    );
}
