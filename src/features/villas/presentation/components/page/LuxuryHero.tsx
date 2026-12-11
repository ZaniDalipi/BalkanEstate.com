import React from 'react';
import { useTranslation } from 'react-i18next';
import { useCountUp } from '../../hooks/useCountUp';
import { DESTINATIONS, type HeroDestination } from './heroDestinations';

/* ── The hero above the results: the collection's size and price, and a destination chip per country ── */
interface LuxuryHeroProps {
    count: number;
    minPrice: number | null;
    /** Only rentals are priced per night; sale villas must not say "/night". */
    isNightly: boolean;
    activeQuery: string;
    onDestinationClick: (dest: HeroDestination) => void;
}

const LuxuryHero: React.FC<LuxuryHeroProps> = ({ count, minPrice, isNightly, activeQuery, onDestinationClick }) => {
    const { t } = useTranslation(['villas']);
    const displayCount = useCountUp(count);
    return (
        <div
            className="relative -mx-3 -mt-2 mb-0 border-b border-black/[0.06]"
            style={{ background: 'linear-gradient(180deg, #fbfbfd 0%, #f4f6f9 100%)' }}
        >
            <div className="relative px-5 pt-6 pb-5 text-center max-w-3xl mx-auto">
                {/* Eyebrow */}
                <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-neutral-400 mb-2">
                    {t('villas:hero.tagline2', 'Curated collection')}
                </p>

                {/* Title */}
                <h2 className="font-semibold tracking-[-0.02em] text-neutral-900 leading-tight mb-1.5" style={{ fontSize: 'clamp(24px,4vw,32px)' }}>
                    {t('villas:hero.title1', 'Luxury')}{' '}
                    <span style={{ color: 'var(--color-villa-gold-deep)' }}>{t('villas:hero.title2', 'Villas')}</span>
                </h2>

                <p className="text-neutral-400 text-[12px] mb-4">
                    {t('villas:hero.privateEstates', 'Private estates · Extraordinary settings · The Balkans')}
                </p>

                {/* Live count */}
                {count > 0 && (
                    <p className="text-[12px] text-neutral-500 mb-4">
                        <span className="font-semibold text-neutral-800">{displayCount}</span>
                        {' '}{count === 1 ? t('villas:hero.villaAvailable', 'villa available') : t('villas:hero.villasAvailable', 'villas available')}
                        {minPrice != null ? (
                            <span className="text-neutral-400"> · {t('villas:hero.from', 'from')} <span className="font-medium" style={{ color: 'var(--color-villa-gold-deep)' }}>€{minPrice.toLocaleString()}</span>{isNightly ? t('villas:perNightSuffix', '/night') : ''}</span>
                        ) : null}
                    </p>
                )}
                {count === 0 && <div className="mb-4" />}

                {/* Destination quick-jumps — clean soft chips */}
                <div className="flex flex-wrap justify-center gap-2">
                    {DESTINATIONS.map(dest => {
                        const isActive = activeQuery === dest.query;
                        return (
                            <button
                                key={dest.query}
                                onClick={() => onDestinationClick(dest)}
                                // 44px tall on touch so the destination row is
                                // tappable without aiming; unchanged on desktop.
                                // lg, not sm — tablets are touch devices here too.
                                className={`min-h-[44px] lg:min-h-0 px-4 lg:px-3 py-2.5 lg:py-1.5 rounded-full text-[13px] lg:text-[12px] font-medium border transition-all touch-manipulation focus-visible:ring-2 focus-visible:ring-[var(--color-villa-gold-calm)]/60 focus:outline-none ${
                                    isActive
                                        ? 'bg-primary/10 text-primary border-primary/40'
                                        : 'bg-white text-neutral-600 border-black/[0.08] hover:border-primary/30 hover:text-primary'
                                }`}
                            >
                                {t(`villas:${dest.labelKey}`, dest.fallback)}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default LuxuryHero;
