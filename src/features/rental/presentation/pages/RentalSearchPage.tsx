import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWarmMap } from '@/src/features/map';
import Toast from '@/components/shared/Toast';
import { SEO } from '@/src/components/seo';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import {
    SEARCH_LIST_PANEL_ID, splitListPanelClass, useFilterShimmer, useListChromeFold, useListPages, useSplitPanels,
} from '@/src/features/search';
import { useRentalSearch } from '../hooks/useRentalSearch';
import { useLoadEntrance } from '../hooks/useLoadEntrance';
import RentalDesktopHeader from '../components/page/RentalDesktopHeader';
import RentalDesktopFilters from '../components/page/RentalDesktopFilters';
import RentalResultsBar from '../components/page/RentalResultsBar';
import RentalResultsBody from '../components/page/RentalResultsBody';
import RentalMapPanel from '../components/page/RentalMapPanel';
import RentalMobileHeader from '../components/page/RentalMobileHeader';
import RentalViewToggle from '../components/page/RentalViewToggle';
import RentalFiltersSheet from '../components/page/RentalFiltersSheet';
import './rentalSearchPage.css';

interface RentalSearchPageProps {
    onToggleSidebar: () => void;
}

/**
 * The rentals page: the list (header, filters, results bar, cards) beside the
 * map on desktop, one at a time with a floating search bar on phones and
 * tablets. The state is in `useRentalSearch`; this file lays the parts out.
 */
const RentalSearchPage: React.FC<RentalSearchPageProps> = ({ onToggleSidebar }) => {
    const { t } = useTranslation(['rental', 'search', 'common']);
    const search = useRentalSearch();
    const { isLoading, activeFilters, mobileView, isMobile, isTablet, listProperties, toast, setToast } = search;

    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const fold = useListChromeFold();
    const animateCards = useLoadEntrance(isLoading);
    // Keyed on the applied filters, not the boxes: a half-typed place name must not flash the placeholders.
    const filtersKey = useMemo(() => JSON.stringify(activeFilters), [activeFilters]);
    const pages = useListPages(listProperties.length, filtersKey);
    const { isSearchFiltering, animateFilteredCards } = useFilterShimmer(filtersKey, 800);

    const showSplitView = !isMobile && !isTablet;
    const showViewToggle = isMobile || isTablet;
    const { listCollapse, mountMap, mountList, listSettledHidden } = useSplitPanels(showSplitView, mobileView);
    // The map's code is its own chunk: fetch it at idle so the first tap on Map finds it ready.
    useWarmMap();

    const mapProps = {
        // The same set the list is drawn from, so a search never lists rentals over a map with no pins.
        properties: search.mapProperties,
        onMapMove: search.handleMapMove,
        userLocation: search.userLocation,
        onSaveSearch: search.handleSaveSearchArea,
        isSaving: search.isSaving,
        isAuthenticated: search.isAuthenticated,
        mapBounds: search.mapBounds,
        drawnBounds: search.drawnBounds,
        onDrawComplete: search.handleDrawComplete,
        isDrawing: search.isDrawing,
        onDrawStart: search.toggleDrawing,
        flyToTarget: search.flyToTarget,
        onFlyComplete: search.onFlyComplete,
        onRecenter: search.handleRecenterOnUser,
        onResetView: search.handleResetView,
        isMobile,
        searchMode: 'manual' as const,
        hoveredPropertyId: search.hoveredPropertyId,
    };

    return (
        <div className="relative flex h-full w-full flex-col lg:flex-row">
            <SEO
                title={t('rental:seo.title', 'Properties for Rent | BalkanEstate')}
                description={t('rental:seo.description', 'Browse rental properties across the Balkans. Find apartments, houses, and villas for rent.')}
                canonical={`${window.location.origin}/rentals`}
                // Filtered views are internal search results: endless
                // combinations, often empty. Only the unfiltered page is indexed.
                noindex={window.location.search.length > 1}
                type="website"
            />

            <Toast show={toast.show} message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, show: false })} />

            {/* Dark gradient background for the left panel */}
            <div className="absolute inset-0 z-0" style={{ background: 'linear-gradient(135deg, #f8f9fc 0%, #eef1f8 50%, #f0f4fa 100%)' }} />

            <div className={`flex h-full w-full flex-col lg:flex-row transition-all duration-300 relative ${isFiltersOpen && (isMobile || isTablet) ? 'blur-sm pointer-events-none' : ''}`}>
                {/* Left Panel: Search + Filters + Property List */}
                <div id={SEARCH_LIST_PANEL_ID} className={`absolute inset-0 z-10 h-full w-full flex flex-col ${splitListPanelClass(showSplitView, listCollapse.collapsed)} search-list-panel lg:border-r lg:border-gray-200 landscape:absolute landscape:w-full landscape:border-r-0`}
                    data-shown={!showViewToggle || mobileView === 'list'}
                    data-settled={listSettledHidden} style={{ background: 'linear-gradient(180deg, rgba(248,249,252,0.98) 0%, rgba(238,241,248,0.95) 100%)' }}>
                    {/* Spacer for floating mobile header */}
                    {(isMobile || isTablet) && <div className="h-14 flex-shrink-0" />}

                    <RentalDesktopHeader search={search} tuckListChrome={fold.tuckListChrome} onCreateRental={() => navigate(paths.createRental())} />
                    <RentalDesktopFilters
                        search={search}
                        tuckListChrome={fold.tuckListChrome}
                        isDesktopFiltersCollapsed={fold.isDesktopFiltersCollapsed}
                        onToggleDesktopFilters={fold.toggleDesktopFilters}
                    />

                    {/* Property List */}
                    <div className="flex-1 overflow-y-auto pb-28 lg:pb-3 glass-scrollbar" data-scroll-container onScroll={fold.handleListScroll} aria-live="polite">
                        <RentalResultsBar search={search} />
                        <RentalResultsBody
                            search={search}
                            mountList={mountList}
                            isSearchFiltering={isSearchFiltering}
                            visibleCount={pages.visibleCount}
                            isLoadingMore={pages.isLoadingMore}
                            loadMoreRef={pages.loadMoreRef}
                            animateEntrance={animateCards || animateFilteredCards}
                        />
                    </div>
                </div>

                <RentalMapPanel search={search} showSplitView={showSplitView} listCollapse={listCollapse} mountMap={mountMap} mapProps={mapProps} />

                {/* Mobile/Tablet View Overlays */}
                {showViewToggle && !isFiltersOpen && (
                    <>
                        <RentalMobileHeader search={search} onToggleSidebar={onToggleSidebar} onOpenFilters={() => setIsFiltersOpen(true)} />
                        <RentalViewToggle mobileView={mobileView} setMobileView={search.setMobileView} />
                    </>
                )}
            </div>

            {(isMobile || isTablet) && isFiltersOpen && (
                <RentalFiltersSheet search={search} onClose={() => setIsFiltersOpen(false)} />
            )}
        </div>
    );
};

export default RentalSearchPage;
