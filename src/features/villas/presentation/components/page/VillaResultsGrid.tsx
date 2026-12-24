import React from 'react';
import { HighlightedPropertiesSection, PropertyCardSkeleton } from '@/src/features/property-details';
import { interleaveInFeedAds } from '@/src/features/promo';
import { LIST_PAGE_SIZE as ITEMS_PER_PAGE } from '@/src/features/search';
import type { Property } from '@/src/shared/types/models';
import AnimatedVillaCard from './AnimatedVillaCard';
import LuxuryHero from './LuxuryHero';
import TrustStrip from './TrustStrip';
import type { HeroDestination } from './heroDestinations';

export interface VillaHeroProps { count: number; minPrice: number | null; isNightly: boolean; activeQuery: string; onDestinationClick: (dest: HeroDestination) => void }

interface VillaResultsGridProps {
    listProperties: Property[];
    visibleCount: number;
    isLoadingMore: boolean;
    loadMoreRef: React.RefObject<HTMLDivElement>;
    animateEntrance: boolean;
    onHover: (id: string | null) => void;
    hero: VillaHeroProps;
}

/** The hero, the highlighted villas and the card grid, a page at a time. */
const VillaResultsGrid: React.FC<VillaResultsGridProps> = ({
    listProperties, visibleCount, isLoadingMore, loadMoreRef, animateEntrance, onHover, hero,
}) => {
    return (
            <>
                {/* Cinematic hero banner — scrolls away */}
                <LuxuryHero {...hero} />
                <TrustStrip />
                <HighlightedPropertiesSection properties={listProperties} />
                <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-3 gap-5 landscape:gap-3 mt-4">
                    {interleaveInFeedAds(
                        listProperties.slice(0, visibleCount).map((property, index) => (
                            <AnimatedVillaCard
                                key={property.id}
                                property={property}
                                index={index}
                                onHover={onHover}
                                animateEntrance={animateEntrance}
                            />
                        )),
                        'villas',
                    )}
                </div>
                {visibleCount < listProperties.length && (
                    <div ref={loadMoreRef}>
                        {isLoadingMore && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-3 gap-5 landscape:gap-3 mt-4">
                                {Array.from({ length: Math.min(ITEMS_PER_PAGE, listProperties.length - visibleCount) }).map((_, i) => (
                                    <PropertyCardSkeleton key={i} index={i} />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </>
    );
};

export default VillaResultsGrid;
