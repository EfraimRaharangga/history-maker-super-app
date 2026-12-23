import * as React from 'react';

interface EmptyStateProps {
    title: string;
    description?: string;
    action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps): React.ReactElement {
    return (
        <div className="rounded-lg bg-stone-100/70 px-5 py-10 text-center">
            <p className="font-heading text-sm font-semibold text-stone-800">{title}</p>
            {description && (
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-stone-500">
                    {description}
                </p>
            )}
            {action && <div className="mt-4 flex justify-center">{action}</div>}
        </div>
    );
}
