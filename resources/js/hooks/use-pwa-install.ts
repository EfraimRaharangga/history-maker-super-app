import * as React from 'react';

interface BeforeInstallPromptEvent extends Event {
    readonly platforms: string[];
    readonly userChoice: Promise<{
        outcome: 'accepted' | 'dismissed';
        platform: string;
    }>;
    prompt(): Promise<void>;
}

export interface UsePwaInstallResult {
    isStandalone: boolean;
    isIosSafari: boolean;
    isAndroid: boolean;
    canNativePrompt: boolean;
    triggerNativeInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

function detectStandalone(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }

    const displayModeStandalone =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(display-mode: standalone)').matches;
    const iosStandalone = Boolean(
        (window.navigator as Navigator & { standalone?: boolean }).standalone,
    );

    return displayModeStandalone || iosStandalone;
}

function detectIosSafari(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }

    const ua = window.navigator.userAgent;
    const isIos =
        /iPad|iPhone|iPod/i.test(ua) ||
        (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);

    return isIos && !isOtherIosBrowser;
}

function detectAndroid(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }

    return /android/i.test(window.navigator.userAgent);
}

export function usePwaInstall(): UsePwaInstallResult {
    const [isStandalone, setIsStandalone] = React.useState<boolean>(() => detectStandalone());
    const [isIosSafari] = React.useState<boolean>(() => detectIosSafari());
    const [isAndroid] = React.useState<boolean>(() => detectAndroid());
    const [deferredPrompt, setDeferredPrompt] =
        React.useState<BeforeInstallPromptEvent | null>(null);

    React.useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const handleBeforeInstallPrompt = (event: Event): void => {
            event.preventDefault();
            setDeferredPrompt(event as BeforeInstallPromptEvent);
        };

        const handleAppInstalled = (): void => {
            setIsStandalone(true);
            setDeferredPrompt(null);
        };

        const mediaQuery =
            typeof window.matchMedia === 'function'
                ? window.matchMedia('(display-mode: standalone)')
                : null;

        const handleDisplayModeChange = (event: MediaQueryListEvent): void => {
            if (event.matches) {
                setIsStandalone(true);
            }
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.addEventListener('appinstalled', handleAppInstalled);
        if (mediaQuery?.addEventListener) {
            mediaQuery.addEventListener('change', handleDisplayModeChange);
        }

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            window.removeEventListener('appinstalled', handleAppInstalled);
            if (mediaQuery?.removeEventListener) {
                mediaQuery.removeEventListener('change', handleDisplayModeChange);
            }
        };
    }, []);

    const triggerNativeInstall = React.useCallback(async (): Promise<
        'accepted' | 'dismissed' | 'unavailable'
    > => {
        if (!deferredPrompt) {
            return 'unavailable';
        }

        try {
            await deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            setDeferredPrompt(null);
            if (choice.outcome === 'accepted') {
                setIsStandalone(true);
            }
            return choice.outcome;
        } catch {
            setDeferredPrompt(null);
            return 'unavailable';
        }
    }, [deferredPrompt]);

    return {
        isStandalone,
        isIosSafari,
        isAndroid,
        canNativePrompt: deferredPrompt !== null,
        triggerNativeInstall,
    };
}
