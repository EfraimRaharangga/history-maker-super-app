import { LayoutGrid, Table2 } from 'lucide-react';
import * as React from 'react';

export type ViewMode = 'cards' | 'table';

interface ViewModeToggleProps {
    value: ViewMode;
    onChange: (value: ViewMode) => void;
}

export function ViewModeToggle({ value, onChange }: ViewModeToggleProps): React.ReactElement {
    return (
        <div className="inline-flex rounded-md bg-stone-100/90 p-0.5 text-xs">
            <button
                type="button"
                onClick={() => onChange('cards')}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded px-2.5 py-1 font-medium transition-colors ${
                    value === 'cards'
                        ? 'bg-white text-stone-900 shadow-2xs'
                        : 'text-stone-500 hover:text-stone-800'
                }`}
            >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Kartu</span>
            </button>
            <button
                type="button"
                onClick={() => onChange('table')}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded px-2.5 py-1 font-medium transition-colors ${
                    value === 'table'
                        ? 'bg-white text-stone-900 shadow-2xs'
                        : 'text-stone-500 hover:text-stone-800'
                }`}
            >
                <Table2 className="h-3.5 w-3.5" />
                <span>Tabel</span>
            </button>
        </div>
    );
}
