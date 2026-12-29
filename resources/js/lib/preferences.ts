export const APP_PREFERENCES_STORAGE_KEY = 'hm_app_preferences';
export const APP_PREFERENCES_CHANGED_EVENT = 'hm:preferences-changed';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface AppPreferences {
    theme: ThemePreference;
    showHomeCalendar: boolean;
    showHomeBanner: boolean;
}

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
    theme: 'system',
    showHomeCalendar: true,
    showHomeBanner: true,
};

const LIGHT_THEME_COLOR = '#FFFBF5';
const DARK_THEME_COLOR = '#16121C';

function isValidTheme(value: unknown): value is ThemePreference {
    return value === 'light' || value === 'dark' || value === 'system';
}

export function sanitizeAppPreferences(raw: unknown): AppPreferences {
    if (!raw || typeof raw !== 'object') {
        return { ...DEFAULT_APP_PREFERENCES };
    }

    const record = raw as Record<string, unknown>;

    return {
        theme: isValidTheme(record.theme) ? record.theme : DEFAULT_APP_PREFERENCES.theme,
        showHomeCalendar:
            typeof record.showHomeCalendar === 'boolean'
                ? record.showHomeCalendar
                : DEFAULT_APP_PREFERENCES.showHomeCalendar,
        showHomeBanner:
            typeof record.showHomeBanner === 'boolean'
                ? record.showHomeBanner
                : DEFAULT_APP_PREFERENCES.showHomeBanner,
    };
}

export function readAppPreferences(): AppPreferences {
    if (typeof window === 'undefined') {
        return { ...DEFAULT_APP_PREFERENCES };
    }

    try {
        const raw = window.localStorage.getItem(APP_PREFERENCES_STORAGE_KEY);
        if (!raw) {
            return { ...DEFAULT_APP_PREFERENCES };
        }
        return sanitizeAppPreferences(JSON.parse(raw));
    } catch {
        return { ...DEFAULT_APP_PREFERENCES };
    }
}

export function resolveIsDark(theme: ThemePreference): boolean {
    if (theme === 'dark') return true;
    if (theme === 'light') return false;
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyThemePreference(theme: ThemePreference): void {
    if (typeof document === 'undefined') {
        return;
    }

    const isDark = resolveIsDark(theme);
    document.documentElement.classList.toggle('dark', isDark);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        meta.setAttribute('content', isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
    }
}

export function writeAppPreferences(next: AppPreferences): AppPreferences {
    const sanitized = sanitizeAppPreferences(next);

    if (typeof window !== 'undefined') {
        try {
            window.localStorage.setItem(APP_PREFERENCES_STORAGE_KEY, JSON.stringify(sanitized));
        } catch {
            // Ignore storage quota or privacy-mode errors safely
        }

        applyThemePreference(sanitized.theme);
        window.dispatchEvent(
            new CustomEvent<AppPreferences>(APP_PREFERENCES_CHANGED_EVENT, {
                detail: sanitized,
            }),
        );
    }

    return sanitized;
}

export function resetAppPreferences(): AppPreferences {
    return writeAppPreferences({ ...DEFAULT_APP_PREFERENCES });
}

export function isDefaultPreferences(prefs: AppPreferences): boolean {
    return (
        prefs.theme === DEFAULT_APP_PREFERENCES.theme &&
        prefs.showHomeCalendar === DEFAULT_APP_PREFERENCES.showHomeCalendar &&
        prefs.showHomeBanner === DEFAULT_APP_PREFERENCES.showHomeBanner
    );
}

export function initAppPreferencesSync(): () => void {
    if (typeof window === 'undefined') {
        return () => {};
    }

    applyThemePreference(readAppPreferences().theme);

    const mediaQuery = window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    const handleSystemChange = (): void => {
        const current = readAppPreferences();
        if (current.theme === 'system') {
            applyThemePreference('system');
        }
    };

    const handleStorage = (event: StorageEvent): void => {
        if (event.key === APP_PREFERENCES_STORAGE_KEY || event.key === null) {
            applyThemePreference(readAppPreferences().theme);
        }
    };

    if (mediaQuery?.addEventListener) {
        mediaQuery.addEventListener('change', handleSystemChange);
    }
    window.addEventListener('storage', handleStorage);

    return () => {
        if (mediaQuery?.removeEventListener) {
            mediaQuery.removeEventListener('change', handleSystemChange);
        }
        window.removeEventListener('storage', handleStorage);
    };
}
