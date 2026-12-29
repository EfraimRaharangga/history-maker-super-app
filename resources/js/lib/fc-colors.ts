import type { FcColorToken } from '@/types';

export interface FcColorStyle {
    label: string;
    dot: string;
    chip: string;
    hex: string;
}

export const FC_COLOR_MAP: Record<FcColorToken, FcColorStyle> = {
    indigo: {
        label: 'Indigo',
        dot: 'bg-indigo-600 dark:bg-indigo-400',
        chip: 'bg-indigo-50 text-indigo-800 border-l-2 border-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-400',
        hex: '#4F46E5',
    },
    emerald: {
        label: 'Emerald',
        dot: 'bg-emerald-600 dark:bg-emerald-400',
        chip: 'bg-emerald-50 text-emerald-800 border-l-2 border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-400',
        hex: '#059669',
    },
    amber: {
        label: 'Amber',
        dot: 'bg-amber-600 dark:bg-amber-400',
        chip: 'bg-amber-50 text-amber-900 border-l-2 border-amber-600 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-400',
        hex: '#D97706',
    },
    rose: {
        label: 'Rose',
        dot: 'bg-rose-600 dark:bg-rose-400',
        chip: 'bg-rose-50 text-rose-800 border-l-2 border-rose-600 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-400',
        hex: '#E11D48',
    },
    teal: {
        label: 'Teal',
        dot: 'bg-teal-600 dark:bg-teal-400',
        chip: 'bg-teal-50 text-teal-800 border-l-2 border-teal-600 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-400',
        hex: '#0D9488',
    },
    slate: {
        label: 'Slate',
        dot: 'bg-slate-600 dark:bg-slate-400',
        chip: 'bg-slate-100 text-slate-800 border-l-2 border-slate-600 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-400',
        hex: '#475569',
    },
    violet: {
        label: 'Violet',
        dot: 'bg-primary',
        chip: 'bg-accent text-accent-foreground border-l-2 border-primary',
        hex: '#7743DB',
    },
    terracotta: {
        label: 'Terracotta',
        dot: 'bg-orange-700 dark:bg-orange-400',
        chip: 'bg-orange-50 text-orange-900 border-l-2 border-orange-700 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-400',
        hex: '#C2410C',
    },
};

export const FC_COLOR_OPTIONS: Array<{ value: FcColorToken; label: string; dot: string }> = (
    Object.keys(FC_COLOR_MAP) as FcColorToken[]
).map((key) => ({
    value: key,
    label: FC_COLOR_MAP[key].label,
    dot: FC_COLOR_MAP[key].dot,
}));

export function getFcColor(token?: string | null): FcColorStyle {
    if (token && token in FC_COLOR_MAP) {
        return FC_COLOR_MAP[token as FcColorToken];
    }
    return FC_COLOR_MAP.violet;
}
