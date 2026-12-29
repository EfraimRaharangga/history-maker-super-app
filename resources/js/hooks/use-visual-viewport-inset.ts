import * as React from 'react';

interface VisualViewportInsetResult {
    keyboardInset: number;
    maxHeight: number | undefined;
    isCompactViewport: boolean;
    handleFocusCapture: (event: React.FocusEvent<HTMLElement>) => void;
}

/**
 * Tracks mobile virtual keyboard height via window.visualViewport so bottom sheets
 * stay visible above the soft keyboard and scroll focused inputs into view.
 */
export function useVisualViewportInset(enabled: boolean): VisualViewportInsetResult {
    const [keyboardInset, setKeyboardInset] = React.useState(0);
    const [maxHeight, setMaxHeight] = React.useState<number | undefined>(undefined);
    const [isCompactViewport, setIsCompactViewport] = React.useState(false);

    React.useEffect(() => {
        if (!enabled || typeof window === 'undefined') {
            setKeyboardInset(0);
            setMaxHeight(undefined);
            setIsCompactViewport(false);
            return;
        }

        const vv = window.visualViewport;

        const update = (): void => {
            const compact = window.innerWidth < 640;
            setIsCompactViewport(compact);

            if (!vv || !compact) {
                setKeyboardInset(0);
                setMaxHeight(undefined);
                return;
            }

            const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
            if (inset > 40) {
                setKeyboardInset(inset);
                setMaxHeight(Math.max(220, Math.round(vv.height - 16)));
            } else {
                setKeyboardInset(0);
                setMaxHeight(undefined);
            }
        };

        update();

        window.addEventListener('resize', update);
        if (vv) {
            vv.addEventListener('resize', update);
            vv.addEventListener('scroll', update);
        }

        return () => {
            window.removeEventListener('resize', update);
            if (vv) {
                vv.removeEventListener('resize', update);
                vv.removeEventListener('scroll', update);
            }
        };
    }, [enabled]);

    const handleFocusCapture = React.useCallback(
        (event: React.FocusEvent<HTMLElement>): void => {
            if (!enabled || typeof window === 'undefined' || window.innerWidth >= 640) {
                return;
            }

            const target = event.target;
            if (
                target instanceof HTMLInputElement ||
                target instanceof HTMLTextAreaElement ||
                target instanceof HTMLSelectElement
            ) {
                window.setTimeout(() => {
                    target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }, 180);
            }
        },
        [enabled],
    );

    return {
        keyboardInset,
        maxHeight,
        isCompactViewport,
        handleFocusCapture,
    };
}
