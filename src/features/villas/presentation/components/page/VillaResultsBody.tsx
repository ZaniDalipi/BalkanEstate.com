import React from 'react';
import { MoreMatchesNote } from '@/src/features/search/search.page';
import { useTranslation } from 'react-i18next';
import OutOfAreaBanner from '@/src/components/search/OutOfAreaBanner';
import { PropertyCardSkeleton } from '@/src/features/property-details';
import Footer from '@/src/shared/components/layout/Footer';
import { SoftIcon } from '@/src/shared/illustrations';
import LuxuryHero from './LuxuryHero';
import TrustStrip from './TrustStrip';
import VillaResultsGrid, { type VillaHeroProps } from './VillaResultsGrid';
import type { VillaSearchState } from './villaPageTypes';

interface VillaResultsBodyProps {
    search: VillaSearchState;
    mountList: boolean;
    isSearchFiltering: boolean;
    visibleCount: number;
    isLoadingMore: boolean;
    loadMoreRef: React.RefObject<HTMLDivElement>;
    animateEntrance: boolean;
    hero: VillaHeroProps;
}

/**
 * Under the results bar: the out-of-area or relaxed-text note, then the
 * placeholders while loading or refreshing, the error with Try again, the
 * empty state, or the cards; the footer last.
 */
const VillaResultsBody: React.FC<VillaResultsBodyProps> = ({
    search, mountList, isSearchFiltering, visibleCount, isLoadingMore, loadMoreRef, animateEntrance, hero,
}) => {
    const { t } = useTranslation(['villas', 'search', 'common']);
    const {
        outOfArea, filters, isQueryUnmatched, fallbackLocation, handleResetFilters, isTextRelaxed, isLoading, isError, retry,
        listProperties, matchCount, setHoveredPropertyId,
    } = search;

    return (
        <>
            {/* Nothing in the searched area: say so, then
                introduce what is listed from elsewhere. Kept out
                of the sticky bar so it scrolls away with the list. */}
            {outOfArea ? (
                <div className="px-3 pt-2 bg-gray-50">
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
                <div className="px-4 pt-2 bg-gray-50">
                    <p className="text-[11px] text-gray-400">
                        {t('villas:showingInArea', {
                            query: filters.query,
                            defaultValue: 'No villa matches “{{query}}” — showing what is available in this area',
                        })}
                    </p>
                </div>
            )}

            {/* Card grid / loading / empty states */}
            <div className="p-3 pt-0 bg-gray-50">
                {!mountList ? null : (isLoading || isSearchFiltering) ? (
                    /* Cinematic loading state */
                    <>
                        <div className="relative -mx-3 -mt-2 mb-4 border-b border-black/[0.06]"
                            style={{ background: 'linear-gradient(180deg, #fbfbfd 0%, #f4f6f9 100%)' }}
                        >
                            <div className="relative px-5 py-8 text-center">
                                <div className="mx-auto w-8 h-8 mb-3 rounded-full border-2 border-neutral-200 border-t-primary animate-spin" />
                                <p className="text-neutral-500 text-xs font-medium">
                                    {t('villas:discoveringVillas', 'Curating your exclusive collection...')}
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-3 gap-5 landscape:gap-3">
                            {[...Array(6)].map((_, i) => <PropertyCardSkeleton key={i} index={i} />)}
                        </div>
                    </>
                ) : isError && listProperties.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-sm text-red-400 mb-2" role="alert">{t('villas:fetchError', 'Failed to fetch villas')}</p>
                        <button onClick={() => void retry()} className="text-sm text-[var(--color-primary)] hover:underline min-h-[44px] px-4">
                            {t('common:tryAgain')}
                        </button>
                    </div>
                ) : listProperties.length === 0 ? (
                    /* Cinematic empty state */
                    <>
                        <LuxuryHero {...hero} />
                        <TrustStrip />
                        <div className="flex justify-center py-8 px-3">
                            <div className="bg-white rounded-2xl shadow-sm p-8 text-center max-w-md w-full border border-[var(--color-villa-gold-bright)]/10">
                                <SoftIcon name="landmark" className="w-14 h-14 mx-auto mb-3" />
                                <h3 className="text-gray-800 font-bold text-lg mb-1">
                                    {t('villas:noProperties', 'No luxury villas found')}
                                </h3>
                                <p className="text-gray-400 text-sm mb-5 leading-relaxed">
                                    {t('villas:noPropertiesHint', 'Try a destination above or adjust your filters')}
                                </p>
                                <button
                                    onClick={handleResetFilters}
                                    className="bg-primary text-white rounded-xl px-5 py-2.5 font-semibold text-sm hover:opacity-90 transition-opacity"
                                >
                                    {t('villas:clearFilters', 'Clear All Filters')}
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <VillaResultsGrid
                        listProperties={listProperties}
                        visibleCount={visibleCount}
                        isLoadingMore={isLoadingMore}
                        loadMoreRef={loadMoreRef}
                        animateEntrance={animateEntrance}
                        onHover={setHoveredPropertyId}
                        hero={hero}
                    />
                )}
                {!isLoading && listProperties.length > 0 && visibleCount >= listProperties.length && <MoreMatchesNote shown={listProperties.length} total={matchCount} />}
                <div className="mt-8 overflow-x-hidden">
                    <Footer contained />
                </div>
            </div>
        </>
    );
};

export default VillaResultsBody;
