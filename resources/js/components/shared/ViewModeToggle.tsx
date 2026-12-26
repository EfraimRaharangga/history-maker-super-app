import { LayoutGrid, Table2 } from 'lucide-react';
import * as React from 'react';

export type ViewMode = 'cards' | 'table';

interface ViewModeToggleProps {
    value: ViewMode;
    onChange: (value: ViewMode) => void;
}

export function ViewModeToggle({ value, onChange }: ViewModeToggleProps): React.ReactElement {
    return (
        <div className="inline-flex rounded-lg bg-secondary p-1 text-xs">
            <button
                type="button"
                onClick={() => onChange('cards')}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors duration-150 sm:min-h-8 ${
                    value === 'cards'
                        ? 'bg-card text-primary shadow-2xs'
                        : 'text-muted-foreground hover:text-ink'
                }`}
            >
                <LayoutGrid className="h-4 w-4" />
                <span>Kartu</span>
            </button>
            <button
                type="button"
                onClick={() => onChange('table')}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors duration-150 sm:min-h-8 ${
                    value === 'table'
                        ? 'bg-card text-primary shadow-2xs'
                        : 'text-muted-foreground hover:text-ink'
                }`}
            >
                <Table2 className="h-4 w-4" />
                <span>Tabel</span>
            </button>
        </div>
    );
}
