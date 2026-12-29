import * as React from 'react';

import {
    APP_PREFERENCES_CHANGED_EVENT,
    APP_PREFERENCES_STORAGE_KEY,
    type AppPreferences,
    isDefaultPreferences,
    readAppPreferences,
    resetAppPreferences,
    type ThemePreference,
    writeAppPreferences,
} from '@/lib/preferences';

export interface UseAppPreferencesResult {
    preferences: AppPreferences;
    setTheme: (theme: ThemePreference) => void;
    setShowHomeCalendar: (show: boolean) => void;
    setShowHomeBanner: (show: boolean) => void;
    updatePreferences: (patch: Partial<AppPreferences>) => void;
    resetPreferences: () => void;
    isDefault: boolean;
}

export function useAppPreferences(): UseAppPreferencesResult {
    const [preferences, setPreferences] = React.useState<AppPreferences>(() =>
        readAppPreferences(),
    );

    React.useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const handlePreferenceEvent = (event: Event): void => {
            const custom = event as CustomEvent<AppPreferences>;
            if (custom.detail) {
                setPreferences(custom.detail);
            } else {
                setPreferences(readAppPreferences());
            }
        };

        const handleStorageEvent = (event: StorageEvent): void => {
            if (event.key === APP_PREFERENCES_STORAGE_KEY || event.key === null) {
                setPreferences(readAppPreferences());
            }
        };

        window.addEventListener(APP_PREFERENCES_CHANGED_EVENT, handlePreferenceEvent);
        window.addEventListener('storage', handleStorageEvent);

        return () => {
            window.removeEventListener(APP_PREFERENCES_CHANGED_EVENT, handlePreferenceEvent);
            window.removeEventListener('storage', handleStorageEvent);
        };
    }, []);

    const updatePreferences = React.useCallback((patch: Partial<AppPreferences>): void => {
        const next = writeAppPreferences({
            ...readAppPreferences(),
            ...patch,
        });
        setPreferences(next);
    }, []);

    const setTheme = React.useCallback(
        (theme: ThemePreference): void => {
            updatePreferences({ theme });
        },
        [updatePreferences],
    );

    const setShowHomeCalendar = React.useCallback(
        (showHomeCalendar: boolean): void => {
            updatePreferences({ showHomeCalendar });
        },
        [updatePreferences],
    );

    const setShowHomeBanner = React.useCallback(
        (showHomeBanner: boolean): void => {
            updatePreferences({ showHomeBanner });
        },
        [updatePreferences],
    );

    const resetPreferences = React.useCallback((): void => {
        setPreferences(resetAppPreferences());
    }, []);

    return {
        preferences,
        setTheme,
        setShowHomeCalendar,
        setShowHomeBanner,
        updatePreferences,
        resetPreferences,
        isDefault: isDefaultPreferences(preferences),
    };
}
