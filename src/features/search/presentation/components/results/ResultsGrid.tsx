import React from 'react';
import type { Property } from '@/src/shared/types/models';
import { HighlightedPropertiesSection, PropertyCardSkeleton } from '@/src/features/property-details';
import OutOfAreaBanner from '@/src/features/search/presentation/components/results/OutOfAreaBanner';
import Footer from '@/src/shared/components/layout/Footer';
import { interleaveInFeedAds } from '@/src/features/promo';
import type { OutOfAreaKind } from '../../../domain/outOfArea';
import { ITEMS_PER_PAGE } from '../../hooks/property-list/usePagedResults';
import AnimatedPropertyCard from './AnimatedPropertyCard';
import MoreMatchesNote from '../MoreMatchesNote';
import EmptyResults from './EmptyResults';
import PropertyListStyles from './PropertyListStyles';

const LAYOUT = {
  desktop: {
    grid: 'grid grid-cols-1 xl:grid-cols-2 landscape:grid-cols-2 gap-6 xl:gap-8 landscape:gap-4',
    more: 'grid grid-cols-1 xl:grid-cols-2 landscape:grid-cols-2 gap-6 xl:gap-8 landscape:gap-4 mt-4',
    placeholders: 6,
  },
  phone: {
    grid: 'grid grid-cols-1 gap-6',
    more: 'grid grid-cols-1 gap-6 mt-4 px-4',
    placeholders: 4,
  },
} as const;

const Skeletons: React.FC<{ className: string; count: number }> = ({ className, count }) => (
  <div className={className}>
    {Array.from({ length: count }).map((_, index) => <PropertyCardSkeleton key={index} index={index} />)}
  </div>
);

/**
 * The results under the header: the out-of-area banner, placeholders while
 * loading, the highlighted strip and the paged cards (with in-feed ads), or
 * the empty state; the footer last. `isLoading` is what the caller counts as
 * loading (desktop: the fetch or the filter refresh; phone: the fetch only),
 * and the banner waits for it.
 */
const ResultsGrid: React.FC<{
  variant: 'desktop' | 'phone';
  properties: Property[];
  /** Every match the list stands for; more than `properties` when the area is crowded. */
  matchCount: number;
  isLoading: boolean;
  visibleCount: number;
  isLoadingMore: boolean;
  loadMoreRef: React.RefObject<HTMLDivElement>;
  animateEntrance: boolean;
  query: string;
  outOfArea: OutOfAreaKind | null;
  isQueryUnmatched: boolean;
  fallbackLocation: string | null;
  onResetFilters: () => void;
  onPropertyHover?: (propertyId: string | null) => void;
}> = (p) => {
  const layout = LAYOUT[p.variant];
  return (
    <div className="p-4 md:p-3 relative z-0">
      <PropertyListStyles />
      {p.outOfArea && !p.isLoading && (
        <OutOfAreaBanner
          kind={p.outOfArea}
          query={p.query}
          isQueryUnmatched={p.isQueryUnmatched}
          location={p.fallbackLocation}
          onResetFilters={p.onResetFilters}
        />
      )}
      {p.isLoading ? (
        <Skeletons className={layout.grid} count={layout.placeholders} />
      ) : p.properties.length > 0 ? (
        <>
          {p.outOfArea !== 'promoted' && <HighlightedPropertiesSection properties={p.properties} />}
          <div className={`${layout.grid} property-grid-transition`}>
            {interleaveInFeedAds(
              p.properties.slice(0, p.visibleCount).map((prop, index) => (
                <AnimatedPropertyCard
                  key={prop.id || `prop-${index}`}
                  property={prop}
                  index={index}
                  onHover={p.onPropertyHover}
                  animateEntrance={p.animateEntrance}
                />
              )),
              'search',
            )}
          </div>
          {p.visibleCount < p.properties.length && (
            <div ref={p.loadMoreRef}>
              {p.isLoadingMore && (
                <Skeletons className={layout.more} count={Math.min(ITEMS_PER_PAGE, p.properties.length - p.visibleCount)} />
              )}
            </div>
          )}
        </>
      ) : (
        <EmptyResults variant={p.variant} onResetFilters={p.onResetFilters} />
      )}
      {!p.isLoading && p.visibleCount >= p.properties.length && <MoreMatchesNote shown={p.properties.length} total={p.matchCount} />}
      <div className="mt-8 overflow-x-hidden">
        <Footer contained />
      </div>
    </div>
  );
};

export default ResultsGrid;
