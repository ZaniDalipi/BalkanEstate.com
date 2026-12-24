import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useWarmMap } from '@/src/features/map';
import Toast from '@/src/shared/components/classic/Toast';
import { SEO } from '@/src/shared/components/seo';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import {
    SEARCH_LIST_PANEL_ID, splitListPanelClass, useFilterShimmer, useListChromeFold, useListPages, useSplitPanels,
} from '@/src/features/search';
import type { Filters } from '@/src/shared/types/models';
import { lowestListedPrice } from '../../domain/villaSearch';
import { villaFilterCount } from '../../domain/villaFilterCount';
import { useVillaCollection } from '../flows/useVillaCollection';
import { useVillaSearch } from '../hooks/useVillaSearch';
import { useFirstLoadEntrance } from '../hooks/useFirstLoadEntrance';
import { useMeasuredHeight } from '../hooks/useMeasuredHeight';
import VillaDesktopHeader from '../components/page/VillaDesktopHeader';
import VillaResultsBar from '../components/page/VillaResultsBar';
import VillaResultsBody from '../components/page/VillaResultsBody';
import VillaMapPanel from '../components/page/VillaMapPanel';
import VillaMobileHeader from '../components/page/VillaMobileHeader';
import VillaViewToggle from '../components/page/VillaViewToggle';
import VillaFiltersSheet from '../components/page/VillaFiltersSheet';
import type { StatusOptionLabels } from '../components/page/villaPageTypes';
import './villaSearchPage.css';

interface VillaSearchPageProps {
    onToggleSidebar: () => void;
}

/**
 * The luxury villas page: the list (header, results bar, cards) beside the
 * map on desktop, one at a time with a floating search bar on phones and
 * tablets. The state is in `useVillaSearch`; this file lays the parts out.
 */
const VillaSearchPage: React.FC<VillaSearchPageProps> = ({ onToggleSidebar }) => {
    const { t } = useTranslation(['villas', 'search', 'common']);
    const floatingHeader = useMeasuredHeight<HTMLDivElement>(56);
    const search = useVillaSearch();
    const {
        isLoading, filters, criteria, listingMode, mobileView, isMobile, isTablet, matchCount, localFilters,
        listProperties, toast, setToast, handleDestinationSelect, isFiltersOpen, setIsFiltersOpen,
    } = search;

    const fold = useListChromeFold();
    const animateCards = useFirstLoadEntrance(isLoading);
    // Keyed on the applied filters, not the boxes: a half-typed place name must not flash the placeholders.
    const filtersKey = useMemo(() => JSON.stringify(criteria), [criteria]);
    const { isSearchFiltering, animateFilteredCards } = useFilterShimmer(filtersKey, 600);
    const pages = useListPages(listProperties.length, filtersKey);

    const activeFilterCount = villaFilterCount(filters);
    const sheetFilterCount = villaFilterCount(localFilters);
    // Only known once every match is listed.
    const minResultPrice = useMemo(
        () => (matchCount > listProperties.length ? null : lowestListedPrice(listProperties)),
        [listProperties, matchCount],
    );
    // The hero shows the whole collection; the results bar shows the filtered one.
    const collection = useVillaCollection();
    const hero = {
        count: collection?.count ?? 0,
        minPrice: collection?.minPrice ?? null,
        isNightly: listingMode === 'rent',
        activeQuery: filters.query ?? '',
        onDestinationClick: handleDestinationSelect,
    };

    const showViewToggle = isMobile || isTablet;
    const { listCollapse, mountMap, mountList, listSettledHidden } = useSplitPanels(!showViewToggle, mobileView);
    // The map's code is its own chunk: fetch it at idle so the first tap on Map finds it ready.
    useWarmMap();

    const mapProps = {
        // The same set the list is drawn from, so a search never lists villas over a map with no pins.
        properties: search.mapProperties,
        clusters: search.mapClusters,
        onMapMove: search.handleMapMove,
        userLocation: search.userLocation,
        onSaveSearch: search.handleSaveSearch,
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

    const statusLabelsFor = (market: Filters['listingType']): StatusOptionLabels => ({
        available: t('villas:filters.statusAvailable', 'Available'),
        closed:
            market === 'rent' ? t('villas:filters.statusRented', 'Rented')
            : market === 'sale' ? t('villas:filters.statusSold', 'Sold')
            : t('villas:filters.statusSoldOrRented', 'Sold & rented'),
        all: t('villas:filters.statusBoth', 'Both'),
    });

    return (
        <div className="relative flex h-full w-full flex-col lg:flex-row">
            <SEO
                title={t('villas:seo.title', 'Luxury Villas for Rent in the Balkans | BalkanEstate')}
                description={t('villas:seo.description', 'Discover exclusive luxury villas for rent in the Balkans. Mountain retreats, lakeside estates, and coastal villas in Croatia, Montenegro, Albania, and more.')}
                canonical={`${window.location.origin}/villas`}
                // Filtered views are internal search results: endless
                // combinations, often empty. Only the unfiltered page is indexed.
                noindex={window.location.search.length > 1}
                type="website"
            />

            <Toast show={toast.show} message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, show: false })} />

            {/* Page background */}
            <div className="absolute inset-0 z-0 bg-gray-50" />

            <div className={`flex h-full w-full flex-col lg:flex-row transition-all duration-300 relative ${isFiltersOpen && (isMobile || isTablet) ? 'blur-sm pointer-events-none' : ''}`}>

                {/* Left Panel: Search + Filters + Property List */}
                <div
                    id={SEARCH_LIST_PANEL_ID}
                    className={`absolute inset-0 z-10 h-full w-full flex flex-col ${splitListPanelClass(!showViewToggle, listCollapse.collapsed)} search-list-panel lg:border-r lg:border-gray-200 landscape:absolute landscape:w-full landscape:border-r-0`}
                    data-shown={!showViewToggle || mobileView === 'list'}
                    data-settled={listSettledHidden}
                    style={{ background: '#F8F9FC' }}
                >
                    {/* Spacer matching the floating mobile/tablet header, so
                        the list starts below it instead of underneath it. */}
                    {(isMobile || isTablet) && (
                        <div className="flex-shrink-0" style={{ height: floatingHeader.height }} aria-hidden />
                    )}

                    <VillaDesktopHeader
                        search={search}
                        tuckListChrome={fold.tuckListChrome}
                        isTablet={isTablet}
                        minResultPrice={minResultPrice}
                        activeFilterCount={activeFilterCount}
                        isDesktopFiltersCollapsed={fold.isDesktopFiltersCollapsed}
                        onToggleDesktopFilters={fold.toggleDesktopFilters}
                        onListVilla={() => navigate(paths.createRental())}
                    />

                    {/* Property List */}
                    {/* pb-44: the floating list/map switch sits 96px up from
                        the bottom and is ~56px tall, so 112px of padding left
                        the last card — and the empty state's own button —
                        sitting underneath it. */}
                    <div className="flex-1 overflow-y-auto pb-44 lg:pb-3 glass-scrollbar" data-scroll-container onScroll={fold.handleListScroll}>
                        <VillaResultsBar
                            search={search}
                            minResultPrice={minResultPrice}
                            hasActiveFilters={activeFilterCount > 0}
                            statusOptionLabels={statusLabelsFor(listingMode)}
                        />
                        <VillaResultsBody
                            search={search}
                            mountList={mountList}
                            isSearchFiltering={isSearchFiltering}
                            visibleCount={pages.visibleCount}
                            isLoadingMore={pages.isLoadingMore}
                            loadMoreRef={pages.loadMoreRef}
                            animateEntrance={animateCards || animateFilteredCards}
                            hero={hero}
                        />
                    </div>
                </div>

                <VillaMapPanel search={search} showViewToggle={showViewToggle} listCollapse={listCollapse} mountMap={mountMap} mapProps={mapProps} />

                {/* Mobile/Tablet overlays */}
                {showViewToggle && !isFiltersOpen && (
                    <>
                        <VillaMobileHeader
                            search={search}
                            headerRef={floatingHeader.ref}
                            activeFilterCount={activeFilterCount}
                            onToggleSidebar={onToggleSidebar}
                            onOpenFilters={() => setIsFiltersOpen(true)}
                        />
                        <VillaViewToggle mobileView={mobileView} setMobileView={search.setMobileView} />
                    </>
                )}
            </div>

            {(isMobile || isTablet) && isFiltersOpen && (
                <VillaFiltersSheet
                    search={search}
                    activeFilterCount={sheetFilterCount}
                    statusOptionLabels={statusLabelsFor(localFilters.listingType)}
                    onClose={() => setIsFiltersOpen(false)}
                />
            )}
        </div>
    );
};

export default VillaSearchPage;
