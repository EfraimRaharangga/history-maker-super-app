import * as React from 'react';

interface ErrorBoundaryState {
    hasError: boolean;
}

export class ErrorBoundary extends React.Component<
    { children: React.ReactNode },
    ErrorBoundaryState
> {
    constructor(props: { children: React.ReactNode }) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(): void {
        // Error captured gracefully to keep the app usable on client runtime issues
    }

    render(): React.ReactNode {
        if (this.state.hasError) {
            return (
                <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-5 py-12 text-center text-foreground">
                    <div className="max-w-sm space-y-4 rounded-xl border border-border bg-card p-6">
                        <h1 className="font-heading text-lg font-semibold text-ink">
                            Terjadi kendala saat memuat halaman
                        </h1>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            Silakan muat ulang halaman. Jika kendala terus muncul, hubungi Leader atau tim pengelola.
                        </p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                        >
                            Muat Ulang Halaman
                        </button>
                    </div>
                </main>
            );
        }

        return this.props.children;
    }
}
