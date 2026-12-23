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
        dot: 'bg-indigo-600',
        chip: 'bg-indigo-50 text-indigo-800 border-l-2 border-indigo-600',
        hex: '#4F46E5',
    },
    emerald: {
        label: 'Emerald',
        dot: 'bg-emerald-600',
        chip: 'bg-emerald-50 text-emerald-800 border-l-2 border-emerald-600',
        hex: '#059669',
    },
    amber: {
        label: 'Amber',
        dot: 'bg-amber-600',
        chip: 'bg-amber-50 text-amber-900 border-l-2 border-amber-600',
        hex: '#D97706',
    },
    rose: {
        label: 'Rose',
        dot: 'bg-rose-600',
        chip: 'bg-rose-50 text-rose-800 border-l-2 border-rose-600',
        hex: '#E11D48',
    },
    teal: {
        label: 'Teal',
        dot: 'bg-teal-600',
        chip: 'bg-teal-50 text-teal-800 border-l-2 border-teal-600',
        hex: '#0D9488',
    },
    slate: {
        label: 'Slate',
        dot: 'bg-slate-600',
        chip: 'bg-slate-100 text-slate-800 border-l-2 border-slate-600',
        hex: '#475569',
    },
    violet: {
        label: 'Violet',
        dot: 'bg-violet-600',
        chip: 'bg-violet-50 text-violet-800 border-l-2 border-violet-600',
        hex: '#7C3AED',
    },
    terracotta: {
        label: 'Terracotta',
        dot: 'bg-orange-700',
        chip: 'bg-orange-50 text-orange-900 border-l-2 border-orange-700',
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
    return FC_COLOR_MAP.indigo;
}
