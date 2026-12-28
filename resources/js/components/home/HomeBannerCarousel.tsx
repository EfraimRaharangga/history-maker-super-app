import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';

import type { HomeBannerItem } from '@/types';

interface HomeBannerCarouselProps {
    banners: HomeBannerItem[];
}

export function HomeBannerCarousel({
    banners = [],
}: HomeBannerCarouselProps): React.ReactElement | null {
    const trackRef = React.useRef<HTMLDivElement | null>(null);
    const [activeIndex, setActiveIndex] = React.useState(0);
    const [isPaused, setIsPaused] = React.useState(false);

    const slideCount = banners.length;

    const scrollToIndex = React.useCallback(
        (index: number): void => {
            const el = trackRef.current;
            if (!el || slideCount === 0) return;
            const next = ((index % slideCount) + slideCount) % slideCount;
            el.scrollTo({ left: el.clientWidth * next, behavior: 'smooth' });
            setActiveIndex(next);
        },
        [slideCount],
    );

    React.useEffect(() => {
        if (slideCount <= 1 || isPaused) return;
        const reducedMotion =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) return;

        const timer = window.setInterval(() => {
            scrollToIndex(activeIndex + 1);
        }, 6000);

        return () => window.clearInterval(timer);
    }, [activeIndex, isPaused, slideCount, scrollToIndex]);

    const handleScroll = (): void => {
        const el = trackRef.current;
        if (!el || el.clientWidth === 0) return;
        const idx = Math.round(el.scrollLeft / el.clientWidth);
        if (idx !== activeIndex && idx >= 0 && idx < slideCount) {
            setActiveIndex(idx);
        }
    };

    if (slideCount === 0) {
        return null;
    }

    return (
        <div
            className="group relative"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
            aria-roledescription="carousel"
            aria-label="Banner informasi"
        >
            <div
                ref={trackRef}
                onScroll={handleScroll}
                className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-xl border border-border/80 bg-secondary"
            >
                {banners.map((banner, idx) => {
                    const isExternal =
                        banner.link_url !== null && /^https?:\/\//i.test(banner.link_url);
                    const slideInner = (
                        <div className="relative aspect-[16/7] w-full overflow-hidden sm:aspect-[16/6]">
                            <img
                                src={banner.image_url}
                                alt={banner.title ?? `Banner ${idx + 1}`}
                                loading={idx === 0 ? 'eager' : 'lazy'}
                                decoding="async"
                                className="h-full w-full object-cover"
                            />
                            {banner.title && (
                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#23192D]/80 via-[#23192D]/35 to-transparent px-4 pt-8 pb-3 sm:px-5 sm:pb-4">
                                    <p className="line-clamp-2 font-heading text-sm font-semibold text-white sm:text-base">
                                        {banner.title}
                                    </p>
                                </div>
                            )}
                        </div>
                    );

                    return (
                        <div key={banner.id} className="w-full shrink-0 snap-start">
                            {banner.link_url ? (
                                isExternal ? (
                                    <a
                                        href={banner.link_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block w-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        {slideInner}
                                    </a>
                                ) : (
                                    <Link
                                        href={banner.link_url}
                                        className="block w-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        {slideInner}
                                    </Link>
                                )
                            ) : (
                                slideInner
                            )}
                        </div>
                    );
                })}
            </div>

            {slideCount > 1 && (
                <>
                    <button
                        type="button"
                        onClick={() => scrollToIndex(activeIndex - 1)}
                        aria-label="Banner sebelumnya"
                        className="absolute top-1/2 left-3 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-card/90 text-ink opacity-0 shadow-xs transition-opacity duration-150 group-hover:opacity-100 hover:bg-card focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:inline-flex"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => scrollToIndex(activeIndex + 1)}
                        aria-label="Banner berikutnya"
                        className="absolute top-1/2 right-3 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-card/90 text-ink opacity-0 shadow-xs transition-opacity duration-150 group-hover:opacity-100 hover:bg-card focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:inline-flex"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>

                    <div className="mt-2.5 flex items-center justify-center gap-1.5">
                        {banners.map((banner, idx) => (
                            <button
                                key={banner.id}
                                type="button"
                                onClick={() => scrollToIndex(idx)}
                                aria-label={`Tampilkan banner ${idx + 1}`}
                                aria-current={idx === activeIndex ? 'true' : undefined}
                                className={`h-1.5 rounded-full transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                                    idx === activeIndex
                                        ? 'w-5 bg-primary'
                                        : 'w-1.5 bg-lavender/80 hover:bg-primary/60'
                                }`}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
