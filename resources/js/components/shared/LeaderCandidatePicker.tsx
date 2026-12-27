import { Check, Search, X } from 'lucide-react';
import * as React from 'react';

import type { CandidateLeaderOption } from '@/types';

interface LeaderCandidatePickerProps {
    id: string;
    candidates: CandidateLeaderOption[];
    value: string;
    onChange: (nextId: string) => void;
    allowEmpty?: boolean;
    emptyLabel?: string;
    placeholder?: string;
}

export function LeaderCandidatePicker({
    id,
    candidates,
    value,
    onChange,
    allowEmpty = false,
    emptyLabel = 'Pilih nanti / kosongkan',
    placeholder = 'Cari nama atau ID anggota...',
}: LeaderCandidatePickerProps): React.ReactElement {
    const [query, setQuery] = React.useState('');

    const selected = React.useMemo(
        () => candidates.find((c) => c.id === value) ?? null,
        [candidates, value],
    );

    const filtered = React.useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (needle === '') {
            return candidates;
        }
        return candidates.filter((c) =>
            [c.name, c.member_code, c.roles_label, c.family_care_name ?? '', c.wilayah_name ?? '']
                .join(' ')
                .toLowerCase()
                .includes(needle),
        );
    }, [candidates, query]);

    return (
        <div className="space-y-2">
            {selected ? (
                <div className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-primary/40 bg-accent/60 px-3 py-2">
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                            {selected.name}{' '}
                            <span className="font-mono text-xs font-normal text-muted-foreground">
                                ({selected.member_code})
                            </span>
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                            {selected.roles_label}
                            {selected.family_care_name ? ` · ${selected.family_care_name}` : ''}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            onChange('');
                            setQuery('');
                        }}
                        aria-label="Hapus pilihan kandidat"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-card hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
            ) : (
                <div className="relative">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                    />
                    <input
                        id={id}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={placeholder}
                        className="h-11 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-sm"
                    />
                </div>
            )}

            <div
                role="listbox"
                aria-label="Daftar kandidat Leader Wilayah FC"
                className="max-h-48 overflow-y-auto rounded-lg border border-border bg-card divide-y divide-border/70"
            >
                {allowEmpty && (
                    <button
                        type="button"
                        role="option"
                        aria-selected={value === ''}
                        onClick={() => {
                            onChange('');
                            setQuery('');
                        }}
                        className={`flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors duration-150 hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none ${
                            value === '' ? 'bg-accent/50 font-medium text-primary' : 'text-muted-foreground'
                        }`}
                    >
                        <span>{emptyLabel}</span>
                        {value === '' && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
                    </button>
                )}

                {filtered.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                        Tidak ada kandidat yang cocok dengan pencarian &quot;{query}&quot;.
                    </p>
                ) : (
                    filtered.map((cand) => {
                        const isSelected = cand.id === value;
                        return (
                            <button
                                key={cand.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                    onChange(cand.id);
                                    setQuery('');
                                }}
                                className={`flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors duration-150 hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none ${
                                    isSelected ? 'bg-accent/60' : ''
                                }`}
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-ink">
                                        {cand.name}{' '}
                                        <span className="font-mono text-xs font-normal text-muted-foreground">
                                            ({cand.member_code})
                                        </span>
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {cand.roles_label}
                                        {cand.family_care_name ? ` · ${cand.family_care_name}` : ''}
                                    </p>
                                </div>
                                {isSelected && (
                                    <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                )}
                            </button>
                        );
                    })
                )}
            </div>
        </div>
    );
}
