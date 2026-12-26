import * as React from 'react';

interface PageHeaderProps {
    eyebrow?: string;
    title: string;
    description?: string;
    actions?: React.ReactNode;
}

export function PageHeader({
    eyebrow,
    title,
    description,
    actions,
}: PageHeaderProps): React.ReactElement {
    return (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
                {eyebrow && (
                    <p className="text-xs font-medium text-primary">
                        {eyebrow}
                    </p>
                )}
                <h1 className="font-heading text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                    {title}
                </h1>
                {description && (
                    <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                    {actions}
                </div>
            )}
        </header>
    );
}
