import React from 'react';
import { useTranslation } from 'react-i18next';
import OutOfAreaBanner from '@/src/components/search/OutOfAreaBanner';
import { HighlightedPropertiesSection, PropertyCardSkeleton } from '@/src/features/property-details';
import { interleaveInFeedAds } from '@/src/features/promo';
import { LIST_PAGE_SIZE as ITEMS_PER_PAGE } from '@/src/features/search';
import { MoreMatchesNote } from '@/src/features/search/search.page';
import Footer from '@/src/shared/components/layout/Footer';
import { SoftIcon } from '@/src/shared/illustrations';
import AnimatedRentalCard from './AnimatedRentalCard';
import type { RentalSearchState } from './rentalPageTypes';

interface RentalResultsBodyProps {
    search: RentalSearchState;
    mountList: boolean;
    isSearchFiltering: boolean;
    visibleCount: number;
    isLoadingMore: boolean;
    loadMoreRef: React.RefObject<HTMLDivElement>;
    animateEntrance: boolean;
}

/**
 * Under the results bar: the out-of-area or relaxed-text note, then the
 * placeholders while loading or refreshing, the error with Try again, the
 * empty state, or the cards a page at a time; the footer last.
 */
const RentalResultsBody: React.FC<RentalResultsBodyProps> = ({
    search, mountList, isSearchFiltering, visibleCount, isLoadingMore, loadMoreRef, animateEntrance,
}) => {
    const { t } = useTranslation(['rental', 'search', 'common']);
    const {
        outOfArea, filters, isQueryUnmatched, fallbackLocation, handleResetFilters, isTextRelaxed, isLoading, isError, retry,
        listProperties, matchCount, setHoveredPropertyId,
    } = search;

    return (
        <>
                {/* Nothing in the searched area: say so, then
                introduce what is listed from elsewhere. */}
            {outOfArea ? (
                <div className="px-3 pt-2">
                    <OutOfAreaBanner
                        kind={outOfArea}
                        query={filters.query}
                        isQueryUnmatched={isQueryUnmatched}
                        location={fallbackLocation}
                        onResetFilters={handleResetFilters}
                    />
                </div>
            ) : isTextRelaxed && (
                /* The typed text matched nothing and the map
                   view is answering — say so instead of passing
                   the results off as exact matches. */
                <div className="px-4 pt-2">
                    <p className="text-xs text-neutral-500">
                        {t('rental:showingInArea', {
                            query: filters.query,
                            defaultValue: 'No rental matches “{{query}}” — showing what is available in this area',
                        })}
                    </p>
                </div>
            )}
            <div className="p-3">
            {!mountList ? null : (isLoading || isSearchFiltering) ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-3 gap-3">
                    {[...Array(6)].map((_, i) => (
                        <PropertyCardSkeleton key={i} index={i} />
                    ))}
                </div>
            ) : isError && listProperties.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-sm text-red-400 mb-2" role="alert">{t('rental:fetchError', 'Failed to fetch rental properties')}</p>
                    <button onClick={() => void retry()} className="text-sm text-blue-600 hover:underline min-h-[44px] px-4">
                        {t('common:tryAgain')}
                    </button>
                </div>
            ) : listProperties.length === 0 ? (
                <div className="text-center py-12">
                    <SoftIcon name="home" className="w-12 h-12 mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-1">{t('rental:noProperties')}</h3>
                    <p className="text-sm text-gray-400 mb-4">{t('rental:noPropertiesHint')}</p>
                    <button
                        onClick={handleResetFilters}
                        className="text-sm text-blue-600 font-medium hover:underline"
                    >
                        {t('rental:filters.reset')}
                    </button>
                </div>
            ) : (
                <>
                    <HighlightedPropertiesSection properties={listProperties} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-3 gap-3">
                        {interleaveInFeedAds(
                            listProperties.slice(0, visibleCount).map((property, index) => (
                                <AnimatedRentalCard
                                    key={property.id}
                                    property={property}
                                    index={index}
                                    onHover={setHoveredPropertyId}
                                    animateEntrance={animateEntrance}
                                />
                            )),
                            'rentals',
                        )}
                    </div>
                    {visibleCount < listProperties.length && (
                        <div ref={loadMoreRef}>
                            {isLoadingMore && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-3 gap-3 mt-3">
                                    {Array.from({ length: Math.min(ITEMS_PER_PAGE, listProperties.length - visibleCount) }).map((_, i) => (
                                        <PropertyCardSkeleton key={i} index={i} />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
            {!isLoading && visibleCount >= listProperties.length && <MoreMatchesNote shown={listProperties.length} total={matchCount} />}
            {/* Footer - Integrated at bottom of property list */}
            <div className="mt-8 overflow-x-hidden">
                <Footer contained />
            </div>
            </div>
        </>
    );
};

export default RentalResultsBody;
