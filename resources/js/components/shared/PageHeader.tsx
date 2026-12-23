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
            <div className="space-y-1">
                {eyebrow && (
                    <p className="font-mono text-[11px] font-medium tracking-wider text-stone-400 uppercase">
                        {eyebrow}
                    </p>
                )}
                <h1 className="font-heading text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
                    {title}
                </h1>
                {description && (
                    <p className="max-w-2xl text-sm leading-relaxed text-stone-500">
                        {description}
                    </p>
                )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}
