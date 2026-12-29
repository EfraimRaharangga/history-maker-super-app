import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { route as routeFn } from 'ziggy-js';

import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { initAppPreferencesSync } from '@/lib/preferences';

declare global {
    const route: typeof routeFn;
}

initAppPreferencesSync();

const appName = import.meta.env.VITE_APP_NAME || 'History Maker Super App';

createInertiaApp({
    title: (title) => (title ? `${title} — ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(
            `./pages/${name}.tsx`,
            import.meta.glob('./pages/**/*.tsx'),
        ) as Promise<ComponentType>,
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(
            <ErrorBoundary>
                <App {...props} />
            </ErrorBoundary>,
        );
    },
    progress: {
        color: '#7743DB',
    },
});
