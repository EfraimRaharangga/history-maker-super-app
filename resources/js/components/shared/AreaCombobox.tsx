import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import * as React from 'react';

import { normalizeAreaName } from '@/data/semarang-areas';
import { cn } from '@/lib/utils';

interface AreaComboboxProps {
    id: string;
    value: string;
    onChange: (next: string) => void;
    options: readonly string[];
    placeholder: string;
    searchPlaceholder?: string;
    emptyHint?: string;
    allowCustom?: boolean;
    disabled?: boolean;
}

/**
 * Inline searchable dropdown tailored for mobile bottom sheets and dialogs.
 * Renders options inside the same DOM subtree (no nested Portal/z-index issues)
 * so tapping immediately shows all choices while supporting search and normalized custom entry.
 */
export function AreaCombobox({
    id,
    value,
    onChange,
    options,
    placeholder,
    searchPlaceholder = 'Cari nama wilayah...',
    emptyHint = 'Area tidak ditemukan di daftar.',
    allowCustom = true,
    disabled = false,
}: AreaComboboxProps): React.ReactElement {
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const containerRef = React.useRef<HTMLDivElement>(null);
    const searchInputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        if (!open) {
            return;
        }

        const timer = window.setTimeout(() => {
            searchInputRef.current?.focus();
            containerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }, 60);

        const handleClickOutside = (event: MouseEvent): void => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent): void => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);

        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    const filteredOptions = React.useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (needle === '') {
            return options;
        }
        return options.filter((opt) => opt.toLowerCase().includes(needle));
    }, [options, query]);

    const normalizedQuery = React.useMemo(() => normalizeAreaName(query), [query]);
    const hasExactMatch = React.useMemo(() => {
        if (normalizedQuery === '') return true;
        const lower = normalizedQuery.toLowerCase();
        return options.some((opt) => opt.toLowerCase() === lower);
    }, [options, normalizedQuery]);

    const handleSelect = (nextValue: string): void => {
        onChange(nextValue);
        setQuery('');
        setOpen(false);
    };

    return (
        <div ref={containerRef} className="relative space-y-2">
            <div className="relative flex items-center">
                <button
                    id={id}
                    type="button"
                    disabled={disabled}
                    aria-expanded={open}
                    aria-haspopup="listbox"
                    onClick={() => {
                        setOpen((prev) => !prev);
                        setQuery('');
                    }}
                    className={cn(
                        'flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-base transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:text-sm',
                        open && 'border-primary ring-1 ring-primary',
                        value ? 'text-foreground' : 'text-muted-foreground',
                        value ? 'pr-16' : 'pr-9',
                    )}
                >
                    <span className="truncate">{value || placeholder}</span>
                </button>

                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                    {value && !disabled && (
                        <button
                            type="button"
                            aria-label="Hapus pilihan"
                            onClick={(event) => {
                                event.stopPropagation();
                                onChange('');
                                setQuery('');
                            }}
                            className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    )}
                    <ChevronDown
                        className={cn(
                            'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150',
                            open && 'rotate-180',
                        )}
                        aria-hidden="true"
                    />
                </div>
            </div>

            {open && (
                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-md">
                    <div className="border-b border-border/80 bg-background/80 p-2">
                        <div className="relative">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <input
                                ref={searchInputRef}
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={searchPlaceholder}
                                className="h-10 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-9 sm:text-sm"
                            />
                        </div>
                    </div>

                    <div
                        role="listbox"
                        className="max-h-52 divide-y divide-border/60 overflow-y-auto"
                    >
                        {filteredOptions.length === 0 ? (
                            <p className="px-3 py-3 text-center text-xs text-muted-foreground">
                                {emptyHint}
                            </p>
                        ) : (
                            filteredOptions.map((opt) => {
                                const selected = value.toLowerCase() === opt.toLowerCase();
                                return (
                                    <button
                                        key={opt}
                                        type="button"
                                        role="option"
                                        aria-selected={selected}
                                        onClick={() => handleSelect(opt)}
                                        className={cn(
                                            'flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none',
                                            selected
                                                ? 'bg-accent/55 font-medium text-primary'
                                                : 'text-foreground',
                                        )}
                                    >
                                        <span className="truncate">{opt}</span>
                                        {selected && (
                                            <Check
                                                className="h-4 w-4 shrink-0 text-primary"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                );
                            })
                        )}

                        {allowCustom && normalizedQuery !== '' && !hasExactMatch && (
                            <button
                                type="button"
                                onClick={() => handleSelect(normalizedQuery)}
                                className="flex min-h-11 w-full items-center gap-2 bg-secondary/50 px-3 py-2 text-left text-sm font-medium text-primary transition-colors duration-150 hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none"
                            >
                                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="truncate">
                                    Gunakan area lain: &quot;{normalizedQuery}&quot;
                                </span>
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
