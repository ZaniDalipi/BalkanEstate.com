import { optimizeImageUrl } from '@/config/mediaConfig';
import React, { useState, useEffect, useRef, memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import OutOfAreaBanner from '@/src/components/search/OutOfAreaBanner';
import MapComponent, { useWarmMap } from '@/src/features/map/components/LazyMap';
import { useDeferredMount } from '@/src/shared/hooks/useDeferredMount';
import { useSettledHidden } from '@/src/shared/hooks/useSettledHidden';
import PropertyCard from '@/src/features/property-details/components/PropertyCard';
import PropertyCardSkeleton from '@/src/features/property-details/components/PropertyCardSkeleton';
import HighlightedPropertiesSection from '@/src/features/property-details/components/HighlightedPropertiesSection';
import { interleaveInFeedAds } from '@/features/promo';
import RentalFilters from './RentalFilters';
import CollapsibleFilterPanel from '@/src/shared/components/CollapsibleFilterPanel';
import { useScrollDirection } from '@/src/shared/hooks/useScrollDirection';
import { useShortLandscape } from '@/src/hooks/useMediaQuery';
import Toast from '@/components/shared/Toast';
import { MoreMatchesNote } from '@/src/features/search/search.page';
import { useRentalSearch } from '../hooks/useRentalSearch';
import UniversalSearchBox from '@/src/features/search/universal/UniversalSearchBox';
import { Squares2x2Icon, MapIcon, AdjustmentsHorizontalIcon, XMarkIcon, Bars3Icon } from '@/constants';
import DefaultAvatar from '@/components/shared/DefaultAvatar';
import { LiquidGlassSwitch } from '@/src/components/ui/LiquidGlassSwitch';
import { Button } from '@/components/ui/liquid-glass-button';
import { Helmet } from 'react-helmet-async';
import { SEO } from '@/src/components/seo';
import Footer from '@/components/shared/Footer';
import { Property } from '@/types';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import ListCollapseTab from '@/src/features/search/splitView/ListCollapseTab';
import MapSearchDock from '@/src/features/search/splitView/MapSearchDock';
import QuickFilterBar from '@/src/features/search/quickFilters/QuickFilterBar';
import { RENTAL_QUICK_TYPES } from '@/src/features/search/quickFilters/quickFilterTypes';
import { useListCollapse } from '@/src/features/search/splitView/useListCollapse';
import { SEARCH_LIST_PANEL_ID, splitListPanelClass, splitMapPanelClass } from '@/src/features/search/splitView/listCollapse';

const ITEMS_PER_PAGE = 20;

// Animated property card — staggered fly-in entrance (matches buy page)
const AnimatedPropertyCard = memo<{
    property: Property;
    index: number;
    onHover?: (id: string | null) => void;
    animateEntrance?: boolean;
}>(({ property, index, onHover, animateEntrance }) => {
    const entranceDelay = animateEntrance ? Math.min(index * 60, 1200) : 0;
    return (
        <div
            className={animateEntrance ? 'rental-card-entrance-fly' : undefined}
            style={animateEntrance ? { '--card-delay': `${entranceDelay}ms` } as React.CSSProperties : undefined}
            onMouseEnter={() => onHover?.(property.id)}
            onMouseLeave={() => onHover?.(null)}
        >
            <PropertyCard property={property} />
        </div>
    );
});

// CSS animation keyframes for rental card entrance
const RentalCardAnimationStyles = () => (
    <style>{`
    @keyframes rentalCardSlideUp {
      0% {
        opacity: 0;
        transform: translateY(30px) scale(0.97);
      }
      100% {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
    .rental-card-entrance-fly {
      opacity: 0;
      animation: rentalCardSlideUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      animation-delay: var(--card-delay, 0ms);
    }
  `}</style>
);

interface RentalSearchPageProps {
    onToggleSidebar: () => void;
}

const RentalSearchPage: React.FC<RentalSearchPageProps> = ({ onToggleSidebar }) => {
    const { t } = useTranslation(['rental', 'search', 'common']);

    const {
        currentUser,
        isLoading,
        isError,
        retry,
        filters,
        criteria,
        properties: rentalProperties,
        isAuthenticated,
        isFiltersOpen,
        setIsFiltersOpen,
        localFilters,
        handleLocalFilterChange,
        applySheet,
        mobileView,
        setMobileView,
        isMobile,
        isTablet,
        isDrawing,
        flyToTarget,
        hoveredPropertyId,
        setHoveredPropertyId,
        userLocation,
        mapBounds,
        drawnBounds,
        mapProperties,
        mapClusters,
        matchCount,
        listProperties,
        toggleDrawing,
        handleDrawComplete,
        handleFilterChange,
        handleFiltersPatch,
        handleSearch,
        handleResetFilters,
        handleSortChange,
        handleMapMove,
        handleRecenterOnUser,
        handleResetView,
        onFlyComplete,
        // City / address search
        mapCentre,
        isSearchingLocation,
        fallbackLocation,
        isTextRelaxed,
        outOfArea,
        isQueryUnmatched,
        handleSelectSuggestion,
        // Save search
        isSaving,
        handleSaveSearchArea,
        // Toast
        toast,
        setToast,
    } = useRentalSearch();

    // Desktop filter panel starts folded and folds itself away again once the
    // visitor scrolls down through the results.
    const [isDesktopFiltersCollapsed, setIsDesktopFiltersCollapsed] = useState(true);
    const { onScroll: handleListScroll, isScrollingDown: isListScrollingDown } = useScrollDirection();
    // Phone held sideways: the header and filters alone fill the ~400px column,
    // so they fold away while the results scroll down (back on the way up).
    const isShortLandscape = useShortLandscape();
    const tuckListChrome = isShortLandscape && isListScrollingDown;
    useEffect(() => {
        if (isListScrollingDown) setIsDesktopFiltersCollapsed(true);
    }, [isListScrollingDown]);

    // Entrance animation: animate cards when rental data first loads
    const [animateCards, setAnimateCards] = useState(true);
    const prevLoadingRef = useRef(true);
    useEffect(() => {
        // Trigger animation when loading transitions from true -> false (data arrived)
        if (prevLoadingRef.current && !isLoading) {
            setAnimateCards(true);
            const timer = setTimeout(() => setAnimateCards(false), 2500);
            return () => clearTimeout(timer);
        }
        prevLoadingRef.current = isLoading;
    }, [isLoading]);

    // Pagination with infinite scroll (matches buy page)
    const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const loadMoreRef = useRef<HTMLDivElement>(null);

    // Stable filter key for change detection. Keyed on the *applied* filters,
    // not the boxes: a half-typed place name should not flash the skeletons.
    const filtersKey = useMemo(() => JSON.stringify(criteria), [criteria]);

    // Reset pagination when filters change
    useEffect(() => {
        setVisibleCount(ITEMS_PER_PAGE);
    }, [filtersKey]);

    // Filter-change skeleton: show shimmer cards briefly so users see the list refresh
    const [isSearchFiltering, setIsSearchFiltering] = useState(false);
    const [animateFilteredCards, setAnimateFilteredCards] = useState(false);
    const isFirstFilterRender = useRef(true);
    const filteringTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => {
        if (isFirstFilterRender.current) {
            isFirstFilterRender.current = false;
            return;
        }
        setIsSearchFiltering(true);
        setAnimateFilteredCards(false);
        if (filteringTimer.current) clearTimeout(filteringTimer.current);
        filteringTimer.current = setTimeout(() => {
            setIsSearchFiltering(false);
            setAnimateFilteredCards(true);
        }, 800);
        return () => { if (filteringTimer.current) clearTimeout(filteringTimer.current); };
    }, [filtersKey]);
    useEffect(() => {
        if (!animateFilteredCards) return;
        const t = setTimeout(() => setAnimateFilteredCards(false), 2000);
        return () => clearTimeout(t);
    }, [animateFilteredCards]);

    // Infinite scroll observer — rootMargin fires early so skeletons appear before true bottom
    useEffect(() => {
        if (!loadMoreRef.current) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isLoadingMore && visibleCount < listProperties.length) {
                    setIsLoadingMore(true);
                    setTimeout(() => {
                        setVisibleCount(prev => Math.min(prev + ITEMS_PER_PAGE, listProperties.length));
                        setIsLoadingMore(false);
                    }, 400);
                }
            },
            { rootMargin: '200px', threshold: 0 }
        );
        observer.observe(loadMoreRef.current);
        return () => observer.disconnect();
    }, [visibleCount, listProperties.length, isLoadingMore]);

    const showSplitView = !isMobile && !isTablet;
    const showViewToggle = isMobile || isTablet;
    // Split view only: the visitor can fold the list away and give the map the whole page.
    const listCollapse = useListCollapse(showSplitView);

    // Off-screen behind the list panel, the map waits for idle rather than
    // being built inside the commit a navigation lands in — see
    // `useDeferredMount`. On screen, it mounts immediately as before.
    const isMapOnScreen = showSplitView || mobileView === 'map';
    const mountMap = useDeferredMount(!isMapOnScreen);
    // The map's code is its own chunk: fetch it at idle so the first tap on Map finds it ready.
    useWarmMap();
    // And the same the other way round: with the map showing, the cards behind
    // it are a screenful of DOM nobody is looking at, built in that same commit.
    const isListOnScreen = showSplitView || mobileView === 'list';
    const mountList = useDeferredMount(!isListOnScreen);
    // Once the list has slid away behind the map, stop rendering it at all.
    const listSettledHidden = useSettledHidden(!isListOnScreen);

    const mapProps = {
        // The same set the list is drawn from, so a search never lists
        // properties over a map with no pins on it.
        properties: mapProperties,
        clusters: mapClusters,
        onMapMove: handleMapMove,
        userLocation,
        onSaveSearch: handleSaveSearchArea,
        isSaving,
        isAuthenticated,
        mapBounds,
        drawnBounds,
        onDrawComplete: handleDrawComplete,
        isDrawing,
        onDrawStart: toggleDrawing,
        flyToTarget,
        onFlyComplete,
        onRecenter: handleRecenterOnUser,
        onResetView: handleResetView,
        isMobile,
        searchMode: 'manual' as const,
        hoveredPropertyId,
    };

    const handleCreateRental = () => {
        navigate(paths.createRental());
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

                    {/* Header with city search — desktop only (mobile uses floating pill bar).
                        Soft liquid-glass bar: frosted white, hairline edge, muted text. */}
                    <div
                        className={`hidden ${tuckListChrome || isTablet ? '' : 'lg:block'} sticky top-0 z-20 border-b border-black/[0.06]`}
                        style={{ background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}
                    >
                        <div className="px-4 pt-3 pb-2 landscape:pt-2 landscape:pb-1 flex items-center justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <SoftIcon name="key" className="w-7 h-7 flex-shrink-0" />
                                    <h1 className="text-lg font-semibold text-neutral-900 tracking-[-0.01em]">{t('rental:title', 'Properties for Rent')}</h1>
                                </div>
                                <p className="text-xs mt-0.5 text-neutral-500">
                                    {listProperties.length > 0 ? (
                                        <>
                                            <span className="font-semibold text-neutral-700">{matchCount}</span>
                                            {' '}{t('rental:propertiesFound', 'properties available')}
                                            {/* The lowest rent is only known once every match is listed. */}
                                            {matchCount === listProperties.length && listProperties.some(p => p.price) && (
                                                <> · {t('rental:from', 'from')} <span className="font-semibold text-neutral-700">€{Math.min(...listProperties.filter(p => p.price).map(p => p.price!)).toLocaleString()}</span>{t('rental:perMonth', '/mo')}</>
                                            )}
                                        </>
                                    ) : (
                                        <span className="text-neutral-400">{t('rental:premiumCollection', 'Rentals across the Balkans')}</span>
                                    )}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleCreateRental}
                                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-primary hover:bg-primary-dark transition-colors active:scale-95 whitespace-nowrap shadow-sm"
                                >
                                    + {t('rental:createListing', 'List for Rent')}
                                </button>
                            </div>
                        </div>

                        {/* Location search — the app's one search box, so a
                            city, a village, a street address or a listing all
                            answer here exactly as they do on the buy page. */}
                        <div className="px-4 pb-2">
                            <UniversalSearchBox
                                value={filters.query}
                                onValueChange={(value) => handleFilterChange('query', value)}
                                onSelect={handleSelectSuggestion}
                                onSubmit={handleSearch}
                                properties={rentalProperties}
                                country={filters.country !== 'any' ? filters.country : undefined}
                                near={mapCentre}
                                placeholder={t('rental:filters.searchCity', 'Search by location...')}
                                aria-label={t('rental:filters.searchCity', 'Search by city or location...')}
                            />
                        </div>

                        {/* Quick-filter chips (view type + key amenities) */}
                        <div className="px-4 pb-3 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                            {[
                                { icon: 'mountain' as SoftIconName, label: 'Mountain', field: 'viewType' as const, value: 'mountain' as const },
                                { icon: 'sea' as SoftIconName, label: 'Sea View', field: 'viewType' as const, value: 'sea' as const },
                                { icon: 'tree' as SoftIconName, label: 'Lake / Forest', field: 'viewType' as const, value: 'park' as const },
                                { icon: 'city' as SoftIconName, label: 'City View', field: 'viewType' as const, value: 'city' as const },
                                { icon: 'pool' as SoftIconName, label: 'Pool', field: 'hasPool' as const, value: true },
                                { icon: 'leaf' as SoftIconName, label: 'Garden', field: 'hasGarden' as const, value: true },
                                { icon: 'spa' as SoftIconName, label: 'Sauna', field: 'amenities' as const, value: 'sauna' },
                                { icon: 'wine' as SoftIconName, label: 'Wine Cellar', field: 'amenities' as const, value: 'wine cellar' },
                                { icon: 'sunrise' as SoftIconName, label: 'Panoramic', field: 'amenities' as const, value: 'panoramic view' },
                            ].map((chip) => {
                                const isActive = chip.field === 'amenities'
                                    ? (filters.amenities || []).includes(chip.value as string)
                                    : (filters as any)[chip.field] === chip.value;
                                return (
                                    <button
                                        key={chip.label}
                                        onClick={() => {
                                            if (chip.field === 'amenities') {
                                                const current = filters.amenities || [];
                                                handleFilterChange('amenities', isActive
                                                    ? current.filter((a: string) => a !== chip.value)
                                                    : [...current, chip.value as string]
                                                );
                                            } else if (chip.field === 'viewType') {
                                                handleFilterChange('viewType', isActive ? 'any' : chip.value);
                                            } else {
                                                handleFilterChange(chip.field, isActive ? null : chip.value);
                                            }
                                        }}
                                        className={`flex-shrink-0 inline-flex items-center gap-1 pl-1.5 pr-3 py-1 rounded-full text-xs font-semibold border transition-all whitespace-nowrap ${
                                            isActive
                                                ? 'bg-primary/10 text-primary border-primary/40'
                                                : 'bg-black/[0.03] text-neutral-500 border-black/[0.07] hover:border-primary/30 hover:text-primary'
                                        }`}
                                    >
                                        <SoftIcon name={chip.icon} className="w-4 h-4 flex-shrink-0" />{chip.label}
                                    </button>
                                );
                            })}
                            {/* Beds quick filter */}
                            {[null, 3, 5].map((beds, idx) => {
                                const label = beds === null ? 'Any' : `${beds}+`;
                                const isActive = (filters.beds ?? null) === beds;
                                return (
                                    <button
                                        key={`beds-${idx}`}
                                        onClick={() => handleFilterChange('beds', beds)}
                                        className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition-all whitespace-nowrap ${
                                            isActive
                                                ? 'bg-primary/10 text-primary border-primary/40'
                                                : 'bg-black/[0.03] text-neutral-500 border-black/[0.07] hover:border-primary/30 hover:text-primary'
                                        }`}
                                    >
                                        {label === 'Any' ? label : <span className="inline-flex items-center gap-1"><SoftIcon name="bed" className="w-4 h-4" />{label}</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Desktop Filters */}
                    <div className={`hidden ${tuckListChrome || isTablet ? '' : 'lg:block'}`} style={{ borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                        <CollapsibleFilterPanel
                            id="rental-desktop-filter-panel"
                            collapsed={isDesktopFiltersCollapsed}
                            onToggle={() => setIsDesktopFiltersCollapsed(c => !c)}
                        >
                            <RentalFilters
                                filters={filters}
                                onFilterChange={handleFilterChange}
                                onSearch={handleSearch}
                                onReset={handleResetFilters}
                                onSaveSearch={handleSaveSearchArea}
                                isSaving={isSaving}
                                compact
                                hideActions
                            />
                        </CollapsibleFilterPanel>
                        {/* Actions stay outside the folding panel so search is always one click away */}
                        <div className="flex items-center justify-end gap-2 px-4 pb-2">
                            <button onClick={handleResetFilters} className="text-[11px] text-gray-400 hover:text-gray-600 py-1.5 transition-colors whitespace-nowrap">
                                {t('rental:filters.reset')}
                            </button>
                            <button
                                onClick={handleSaveSearchArea}
                                disabled={isSaving}
                                className="text-[11px] text-primary hover:text-primary-dark py-1.5 px-2 border border-primary/30 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                            >
                                {isSaving ? t('search:saving', 'Saving...') : t('search:saveSearch', 'Save Search')}
                            </button>
                            <Button variant="cool" size="sm" onClick={() => handleSearch()} className="text-xs font-semibold whitespace-nowrap rounded-xl">
                                {t('rental:filters.search')}
                            </Button>
                        </div>
                    </div>

                    {/* Property List */}
                    <div className="flex-1 overflow-y-auto pb-28 lg:pb-3 glass-scrollbar" data-scroll-container onScroll={handleListScroll} aria-live="polite">
                        {/* Results count + location + sort bar */}
                        <div className="sticky top-0 bg-white z-[100] border-b border-neutral-200">
                            <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                    <p className="text-xs text-neutral-500 font-semibold flex-shrink-0 whitespace-nowrap">{t('search:resultsFound', { count: matchCount })}</p>
                                    {isSearchingLocation && (
                                        <span className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary flex-shrink-0" aria-hidden="true" />
                                    )}
                                    {filters.query && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium truncate max-w-[140px]">
                                            <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
                                            <span className="truncate">{filters.query}</span>
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                    {(filters.query || filters.country !== 'any' || filters.minPrice || filters.maxPrice || filters.beds || filters.baths || (filters.propertyType && filters.propertyType !== 'any')) && (
                                        <button
                                            onClick={handleResetFilters}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 active:bg-red-200 transition-colors"
                                            aria-label={t('search:filters.resetFilters', 'Reset filters')}
                                        >
                                            <XMarkIcon className="w-3.5 h-3.5" />
                                            {t('common:reset', 'Reset')}
                                        </button>
                                    )}
                                    <div className="relative z-[101]">
                                        <select
                                            id="rentalSortBy"
                                            name="sortBy"
                                            value={filters.sortBy || 'newest'}
                                            onChange={(e) => handleSortChange(e.target.value)}
                                            aria-label={t('search:filters.sortBy', 'Sort properties by')}
                                            className="block w-full max-w-[9.5rem] truncate text-xs bg-white border border-neutral-300 rounded-xl text-neutral-900 px-3 py-1.5 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all appearance-none pr-8"
                                        >
                                            <option value="newest">{t('search:sort.newest')}</option>
                                            <option value="oldest">{t('search:sort.oldest')}</option>
                                            <option value="price_asc">{t('search:sort.priceAsc')}</option>
                                            <option value="price_desc">{t('search:sort.priceDesc')}</option>
                                            <option value="beds_desc">{t('search:sort.bedsDesc')}</option>
                                            <option value="baths_desc">{t('search:sort.bathsDesc')}</option>
                                            <option value="sqft_desc">{t('search:sort.areaDesc')}</option>
                                            <option value="sqft_asc">{t('search:sort.areaAsc')}</option>
                                            <option value="year_built_desc">{t('search:sort.yearBuiltDesc')}</option>
                                            <option value="featured">{t('search:sort.featured')}</option>
                                            <option value="price_reduced">{t('search:sort.priceReduced')}</option>
                                        </select>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-neutral-500">
                                            <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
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
                                <RentalCardAnimationStyles />
                                <HighlightedPropertiesSection properties={listProperties} />
                                <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-3 gap-3">
                                    {interleaveInFeedAds(
                                        listProperties.slice(0, visibleCount).map((property, index) => (
                                            <AnimatedPropertyCard
                                                key={property.id}
                                                property={property}
                                                index={index}
                                                onHover={setHoveredPropertyId}
                                                animateEntrance={animateCards || animateFilteredCards}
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
                    </div>
                </div>

                {/* Right Panel: Map */}
                <div className={`h-full w-full ${splitMapPanelClass(showSplitView, listCollapse.collapsed)} lg:flex-shrink-0 relative z-0 overflow-hidden landscape:w-full`}>
                    <div
                        className="search-map-stage absolute inset-0 overflow-hidden"
                        data-shown={!showViewToggle || mobileView === 'map'}
                    >
                        {mountMap && <MapComponent {...mapProps} />}
                    </div>

                    {showSplitView && (
                        <>
                            {/* The search box is in the list's header: folded away, the map gets its own. */}
                            <MapSearchDock
                                shown={listCollapse.collapsed}
                                onReset={handleResetFilters}
                                extras={<QuickFilterBar filters={filters} onFiltersChange={handleFiltersPatch} onResetAll={handleResetFilters} resultCount={isLoading ? null : matchCount} propertyTypes={RENTAL_QUICK_TYPES} />}
                            >
                                <UniversalSearchBox
                                    value={filters.query}
                                    onValueChange={(value) => handleFilterChange('query', value)}
                                    onSelect={handleSelectSuggestion}
                                    onSubmit={handleSearch}
                                    properties={rentalProperties}
                                    country={filters.country !== 'any' ? filters.country : undefined}
                                    near={mapCentre}
                                    variant="bare"
                                    className="flex-1 min-w-0"
                                    placeholder={t('rental:filters.searchCity', 'Search city...')}
                                    aria-label={t('rental:filters.searchCity', 'Search by city or location...')}
                                />
                            </MapSearchDock>
                            <ListCollapseTab
                                collapsed={listCollapse.collapsed}
                                onToggle={listCollapse.toggle}
                                count={isLoading ? null : matchCount}
                            />
                        </>
                    )}
                </div>

                {/* Mobile/Tablet View Overlays */}
                {showViewToggle && !isFiltersOpen && (
                    <>
                        {/* Mobile and tablet (incl. a phone held sideways): floating search
                            bar overlay (matches buy page pattern). Tablets had no search or
                            filters in list view: this bar was phone-only and the desktop
                            header only shows in split view. */}
                        {(isMobile || isTablet) && (
                            <div
                                data-map-overlay
                                className="absolute top-0 left-0 right-0 z-[100] pb-2 landscape:pb-1.5 pointer-events-none"
                                style={{
                                    paddingTop: 'var(--floating-search-top-pad)',
                                    paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 8px)',
                                    // Stop short of the floating header (Subscribe / New / account) on md+.
                                    paddingRight: 'max(calc(env(safe-area-inset-right, 0px) + 8px), var(--floating-header-w, 0px))',
                                }}
                            >
                                <div className="pointer-events-auto w-full space-y-2">
                                    <div
                                        className="w-full bg-white/60 backdrop-blur-md rounded-full p-1 flex items-center gap-0.5 sm:gap-1 border border-white/40"
                                        style={{
                                            boxShadow: '0 8px 32px rgba(31, 38, 135, 0.15), inset 0 0 20px rgba(255, 255, 255, 0.3)',
                                        }}
                                    >
                                        <button
                                            onClick={onToggleSidebar}
                                            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
                                            aria-label={t('common:aria.openMenu')}
                                        >
                                            <Bars3Icon className="w-6 h-6 text-neutral-800"/>
                                        </button>
                                        <UniversalSearchBox
                                            value={filters.query}
                                            onValueChange={(value) => handleFilterChange('query', value)}
                                            onSelect={handleSelectSuggestion}
                                            onSubmit={handleSearch}
                                            properties={rentalProperties}
                                            country={filters.country !== 'any' ? filters.country : undefined}
                                            near={mapCentre}
                                            variant="bare"
                                            className="flex-1 min-w-0"
                                            placeholder={t('rental:filters.searchCity', 'Search city...')}
                                            aria-label={t('rental:filters.searchCity', 'Search by city or location...')}
                                        />
                                        <button
                                            onClick={() => setIsFiltersOpen(true)}
                                            className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
                                            aria-label={t('common:aria.openFilters')}
                                        >
                                            <AdjustmentsHorizontalIcon className="w-6 h-6 text-neutral-800"/>
                                        </button>
                                        {isAuthenticated && currentUser && (
                                            <button
                                                onClick={() => navigate(paths.account())}
                                                className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50 mr-0.5"
                                                aria-label={t('common:aria.myAccount')}
                                            >
                                                <div className="w-8 h-8 rounded-full overflow-hidden">
                                                    {currentUser.avatarUrl ? (
                                                        <img src={optimizeImageUrl(currentUser.avatarUrl, { width: 64 }) || currentUser.avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" aria-hidden="true" />
                                                    ) : (
                                                        <DefaultAvatar gender={currentUser.gender} seed={currentUser.id || currentUser.name} avatarOptions={currentUser.avatarOptions} />
                                                    )}
                                                </div>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Floating List/Map toggle */}
                        <div className="absolute bottom-28 xs:bottom-32 sm:bottom-28 md:bottom-6 landscape:bottom-16 left-0 right-0 z-[100] p-3 sm:p-4 landscape:p-2 pointer-events-none flex justify-center" style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)' }}>
                            <div className="pointer-events-auto mx-auto w-fit" role="tablist" aria-label={t('common:aria.viewToggle')}>
                                <LiquidGlassSwitch
                                    options={[
                                        { value: 'list', label: t('search:map.list'), icon: <Squares2x2Icon className="w-full h-full" /> },
                                        { value: 'map', label: t('search:map.showMap'), icon: <MapIcon className="w-full h-full" /> },
                                    ]}
                                    value={mobileView}
                                    onChange={(val) => setMobileView(val as 'list' | 'map')}
                                    size="md"
                                />
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Mobile Filters Modal */}
            {(isMobile || isTablet) && isFiltersOpen && (
                <div className="fixed inset-0 z-[1100] flex flex-col">
                    {/* z-[1100]: a full-screen sheet, so above the sidebar rail (50) and the floating header (1001); below the menu drawer (1300) and dialogs (5000+). */}
                    <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setIsFiltersOpen(false)} />
                    <div className="relative w-full h-full flex items-end sm:items-center justify-center p-0 sm:p-4">
                        <div className="relative w-full sm:max-w-md sm:rounded-xl rounded-t-xl max-h-[85vh] overflow-y-auto glass-scrollbar glass-panel" onClick={e => e.stopPropagation()}>
                            <div className="sticky top-0 z-10 px-4 py-3 flex items-center justify-between" style={{ background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                                <h2 className="text-lg font-bold text-gray-900">{t('rental:filters.title')}</h2>
                                <Button variant="glass" size="icon" onClick={() => setIsFiltersOpen(false)} className="rounded-xl" aria-label={t('common:aria.closeFilters')}>
                                    <XMarkIcon className="w-5 h-5 text-gray-500" />
                                </Button>
                            </div>
                            <RentalFilters
                                filters={localFilters}
                                onFilterChange={handleLocalFilterChange}
                                onSearch={applySheet}
                                onReset={handleResetFilters}
                                onSaveSearch={handleSaveSearchArea}
                                isSaving={isSaving}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RentalSearchPage;
