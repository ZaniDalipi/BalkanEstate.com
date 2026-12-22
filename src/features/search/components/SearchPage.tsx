import { optimizeImageUrl } from '@/config/mediaConfig';
import React from 'react';
import { useTranslation } from 'react-i18next';
import MapComponent, { useWarmMap } from '@/src/features/map/components/LazyMap';
import PropertyList from './PropertyList';
import { Property, ChatMessage, AiSearchQuery } from '@/types';
import { Bars3Icon, UserCircleIcon, AdjustmentsHorizontalIcon, Squares2x2Icon, XMarkIcon, MapIcon } from '@/constants';
import DefaultAvatar from '@/components/shared/DefaultAvatar';
import { LiquidGlassSwitch } from '@/src/components/ui/LiquidGlassSwitch';
import AiSearch from './AiSearch';
import Modal from '@/components/shared/Modal';
import Toast from '@/components/shared/Toast';
import { Helmet } from 'react-helmet-async';
import { SEO } from '@/src/components/seo';
import { useSearchPage } from '../presentation/hooks/useSearchPage';
import SearchErrorNotice from '../presentation/components/SearchErrorNotice';
import { useViewSwitchGuard } from '../hooks/useViewSwitchGuard';
import { useListMemory } from '../hooks/useListMemory';
import { planPanels } from '../utils/panelHandoff';
import ListPendingSkeleton from './ListPendingSkeleton';
import PanelFadeIn from './PanelFadeIn';
import { generatePropertySlug } from '@/utils/slug';
import SearchHeader from './SearchHeader';
import SearchLocationBar from './SearchLocationBar';
import SearchMobileFilters from './SearchMobileFilters';
import { useDeferredMount } from '@/src/shared/hooks/useDeferredMount';
import { useSettledHidden } from '@/src/shared/hooks/useSettledHidden';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SoftIcon } from '@/src/shared/illustrations';
import MapLoadingVeil from '@/src/features/map/components/MapLoadingVeil';
import ListCollapseTab from '../splitView/ListCollapseTab';
import MapSearchDock from '../splitView/MapSearchDock';
import QuickFilterBar from '../quickFilters/QuickFilterBar';
import { SALE_QUICK_TYPES } from '@/src/features/search/quickFilters/quickFilterTypes';
import { useListCollapse } from '../splitView/useListCollapse';
import { SEARCH_LIST_PANEL_ID, splitListPanelClass, splitMapPanelClass } from '../splitView/listCollapse';

/** The panels' slide (420ms in src/index.css) plus a frame: nothing heavy happens before it ends. */
const PANEL_SLIDE_MS = 450;
/** After the leaving panel is torn down, before the arriving one is built: lets that commit paint. */
const PANEL_GAP_MS = 120;

const AiChatModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    properties: Property[];
    onApplyFilters: (query: AiSearchQuery) => void;
    history: ChatMessage[];
    onHistoryChange: (history: ChatMessage[]) => void;
}> = ({ isOpen, onClose, ...aiSearchProps }) => {
    const { t } = useTranslation(['search']);
    return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" title={t('search:ai.title', 'AI Property Search')}>
        <div className="h-[70vh] flex flex-col">
            <AiSearch {...aiSearchProps} isMobile={true} />
        </div>
    </Modal>
    );
};

interface SearchPageProps {
    onToggleSidebar: () => void;
}

const SearchPage: React.FC<SearchPageProps> = ({ onToggleSidebar }) => {
    const {
        // Translation
        t,
        // Context & state
        dispatch,
        updateSearchPageState,
        properties,
        isAuthenticated,
        isLoadingProperties,
        currentUser,
        // Search page state (from context)
        filters,
        mobileView,
        searchMode,
        aiChatHistory,
        isAiChatModalOpen,
        isFiltersOpen,
        // Local state
        isMobile,
        isTablet,
        toast,
        setToast,
        isSaving,
        isDrawing,
        flyToTarget,
        localFilters,
        searchWrapperRef,
        isSearchingLocation,
        hoveredPropertyId,
        setHoveredPropertyId,
        showMapHint,
        setShowMapHint,
        showDrawHint,
        setShowDrawHint,
        fallbackLocation,
        // Computed
        mapBounds,
        mapCentre,
        drawnBounds,
        mapProperties,
        mapClusters,
        matchCount,
        isTextRelaxed,
        outOfArea,
        isQueryUnmatched,
        isSearchError,
        retrySearch,
        listProperties,
        seoTitle,
        seoDescription,
        // Handlers
        handleSelectSuggestion,
        toggleDrawing,
        handleDrawComplete,
        handleFilterChange,
        handleSearch,
        handleLocalFilterChange,
        handleResetFilters,
        handleFiltersPatch,
        handleSortChange,
        handleSaveSearch,
        handleSaveSearchArea,
        handleSaveSearchFilters,
        handleSearchClick,
        handleSearchModeChange,
        handleAiChatHistoryChange,
        handleMapMove,
        handleRecenterOnUser,
        handleResetView,
        handleApplyAiFilters,
        handleApplyFiltersFromModal,
        onFlyComplete,
        userLocation,
    } = useSearchPage();

    // Stable callback for opening auth modal - avoids passing dispatch to PropertyList
    const handleOpenAuthModal = React.useCallback(() => {
        dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
    }, [dispatch]);

    // Zillow-style layout: split view only at lg+ (1024px), full-width with toggle on md tablets
    const showSplitView = !isMobile && !isTablet;
    const showViewToggle = isMobile || isTablet;
    // Split view only: the visitor can fold the list away and give the map the whole page.
    const listCollapse = useListCollapse(showSplitView);

    // The two panels are the expensive halves of this page. In split view both
    // are on screen and each mounts at idle (`useDeferredMount`). On a phone or
    // tablet only one is, and they hand over to each other (`planPanels` below).
    // If the last page in this tab was killed during a List/Map switch, open
    // lighter: on the list, with the map built only when the visitor asks.
    const { recovered, switched, beginSwitch } = useViewSwitchGuard();
    const shownView = recovered && !switched ? 'list' : mobileView;
    const isMapOnScreen = showSplitView || shownView === 'map';
    const deferredMap = useDeferredMount(!isMapOnScreen, { idle: !recovered });
    const isListOnScreen = showSplitView || shownView === 'list';
    const deferredList = useDeferredMount(!isListOnScreen);
    // Released once its slide away is over; gone a moment after that, when
    // the teardown has been committed and the other panel may be built.
    const listReleased = useSettledHidden(!isListOnScreen, PANEL_SLIDE_MS);
    const listGone = useSettledHidden(!isListOnScreen, PANEL_SLIDE_MS + PANEL_GAP_MS);
    const mapReleased = useSettledHidden(!isMapOnScreen, PANEL_SLIDE_MS);
    const mapGone = useSettledHidden(!isMapOnScreen, PANEL_SLIDE_MS + PANEL_GAP_MS);
    // On a phone or tablet only one panel is on screen, and the list's photos
    // beside a WebGL map with its pins are what get Safari to kill the tab. So
    // the panels hand over: the one leaving is torn down before the one arriving
    // is built (see `planPanels`), and `useListMemory` brings the visitor back to
    // the same card. The map's own view is restored from `mapViewMemory`.
    const { renderList: mountList, renderMap: mountMap, listPending, mapPending } = planPanels({
        oneAtATime: showViewToggle,
        listWanted: isListOnScreen,
        mapWanted: isMapOnScreen,
        listReleased,
        listGone,
        mapReleased,
        mapGone,
        deferredList,
        deferredMap,
    });
    const listMemory = useListMemory(showViewToggle && !mountList, filters);
    // The map's code is its own chunk: fetch it at idle so the first tap on Map finds it ready.
    useWarmMap();

    const mapProps = {
        // The same set the list is drawn from, so a search never lists
        // properties over a map with no pins on it.
        properties: mapProperties,
        clusters: mapClusters,
        onMapMove: handleMapMove,
        userLocation: userLocation,
        onSaveSearch: handleSaveSearchArea,
        isSaving: isSaving,
        isAuthenticated: isAuthenticated,
        mapBounds: mapBounds,
        drawnBounds: drawnBounds,
        onDrawComplete: handleDrawComplete,
        isDrawing: isDrawing,
        onDrawStart: toggleDrawing,
        flyToTarget: flyToTarget,
        onFlyComplete: onFlyComplete,
        onRecenter: handleRecenterOnUser,
        onResetView: handleResetView,
        isMobile: isMobile,
        searchMode: searchMode,
        hoveredPropertyId: hoveredPropertyId,
    };

    const propertyListProps = {
        properties: listProperties,
        matchCount: matchCount,
        filters: filters,
        onFilterChange: handleFilterChange,
        onSearchClick: handleSearchClick,
        onResetFilters: handleResetFilters,
        onSortChange: handleSortChange,
        onSaveSearch: handleSaveSearchFilters,
        isSaving: isSaving,
        isMobile: isMobile,
        showFilters: !isMobile,
        showList: true,
        searchMode: searchMode,
        onSearchModeChange: handleSearchModeChange,
        onApplyAiFilters: handleApplyAiFilters,
        isAreaDrawn: !!drawnBounds,
        aiChatHistory: aiChatHistory,
        onAiChatHistoryChange: handleAiChatHistoryChange,
        onDrawStart: toggleDrawing,
        isDrawing: isDrawing,
        isSearchingLocation: isSearchingLocation,
        onPropertyHover: setHoveredPropertyId,
        onSelectSuggestion: handleSelectSuggestion,
        fallbackLocation: fallbackLocation,
        isTextRelaxed: isTextRelaxed,
        outOfArea: outOfArea,
        isQueryUnmatched: isQueryUnmatched,
        // Passed directly to avoid PropertyList subscribing to AppContext
        isLoadingProperties: isLoadingProperties,
        isAuthenticated: isAuthenticated,
        onOpenAuthModal: handleOpenAuthModal,
        initialVisibleCount: listMemory.initialVisibleCount,
        onVisibleCountChange: listMemory.onVisibleCountChange,
    };

    // Say why the page reopened on the list instead of leaving it a mystery.
    const recoveredMessage = t('search:ui.searchPage.recoveredFromCrash', 'The page restarted to free memory. The map loads when you tap Map.');
    React.useEffect(() => {
        if (recovered && showViewToggle) setToast({ show: true, message: recoveredMessage, type: 'success' });
        // Once, when the recovered page first shows: not on every re-render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [recovered]);

    return (
        <div className={`relative flex h-full w-full flex-col lg:flex-row ${(isMobile || isTablet) && isFiltersOpen ? 'overflow-hidden' : ''}`}>
            {/* Search progress bar — shown while properties are loading */}
            {isLoadingProperties && (
                <div
                    className="fixed top-0 left-0 right-0 z-[9999] h-0.5 overflow-hidden"
                    role="progressbar"
                    aria-label={t('search:ui.searchPage.loadingProperties', 'Loading properties')}
                >
                    <div
                        className="h-full bg-blue-600"
                        style={{
                            animation: 'search-progress 2s ease-in-out infinite',
                        }}
                    />
                    <style>{`
                        @keyframes search-progress {
                            0%   { width: 0%;   margin-left: 0%; }
                            50%  { width: 70%;  margin-left: 15%; }
                            100% { width: 0%;   margin-left: 100%; }
                        }
                    `}</style>
                </div>
            )}
            {/* Dynamic SEO for Search Page */}
            <SEO
                title={seoTitle}
                description={seoDescription}
                canonical={`${window.location.origin}/search`}
                // Filtered views are internal search results: endless
                // combinations, often empty. Only the unfiltered page is indexed.
                noindex={window.location.search.length > 1}
                type="website"
            />
            {/* The map and results have no visible page title, so the page's
                heading is given to assistive tech and crawlers here. */}
            <h1 className="sr-only">{seoTitle}</h1>

            {/* ItemList JSON-LD schema for search results - enables rich carousel in Google */}
            {listProperties.length > 0 && (
                <Helmet>
                    <script type="application/ld+json">
                        {JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'ItemList',
                            name: seoTitle,
                            description: seoDescription,
                            url: `${window.location.origin}/search${window.location.search}`,
                            numberOfItems: listProperties.length,
                            itemListElement: listProperties.slice(0, 20).map((p: Property, i: number) => ({
                                '@type': 'ListItem',
                                position: i + 1,
                                url: `${window.location.origin}/property/${generatePropertySlug(p)}`,
                                name: p.title || `${p.beds ? p.beds + '-Bed ' : ''}${p.propertyType || 'Property'} in ${p.city}, ${p.country}`,
                                ...(p.imageUrl && { image: p.imageUrl }),
                                item: {
                                    '@type': 'RealEstateListing',
                                    name: p.title || `${p.beds ? p.beds + '-Bed ' : ''}${p.propertyType || 'Property'} in ${p.city}, ${p.country}`,
                                    url: `${window.location.origin}/property/${generatePropertySlug(p)}`,
                                    ...(p.imageUrl && { image: p.imageUrl }),
                                    ...(p.price && {
                                        offers: {
                                            '@type': 'Offer',
                                            price: p.price,
                                            priceCurrency: p.currency || 'EUR',
                                            availability: 'https://schema.org/InStock',
                                        },
                                    }),
                                    ...(p.beds && { numberOfBedrooms: p.beds }),
                                    ...(p.baths && { numberOfBathroomsTotal: p.baths }),
                                    ...(p.sqft && {
                                        floorSize: {
                                            '@type': 'QuantitativeValue',
                                            value: p.sqft,
                                            unitCode: 'MTK',
                                            unitText: 'm²',
                                        },
                                    }),
                                    address: {
                                        '@type': 'PostalAddress',
                                        addressLocality: p.city,
                                        addressCountry: p.country,
                                    },
                                },
                            })),
                        })}
                    </script>
                </Helmet>
            )}

             <div className="absolute inset-0 z-0 bg-neutral-50"></div>
            <Toast show={toast.show} message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, show: false })} />
            <AiChatModal
                isOpen={isAiChatModalOpen}
                onClose={() => updateSearchPageState({ isAiChatModalOpen: false })}
                properties={properties}
                onApplyFilters={handleApplyAiFilters}
                history={aiChatHistory}
                onHistoryChange={(newHistory: ChatMessage[]) => updateSearchPageState({ aiChatHistory: newHistory })}
            />

            {/* Main Content Wrapper */}
            <div className={`flex h-full w-full flex-col lg:flex-row transition-all duration-300 relative ${(isMobile || isTablet) && isFiltersOpen ? 'blur-sm pointer-events-none' : ''}`}>
                {/* --- Left Panel: List & Filters --- */}
                {/* On mobile/tablet: full-width overlay with slide animation. On lg+: side panel in split view */}
                 <div ref={listMemory.panelRef} id={SEARCH_LIST_PANEL_ID} className={`absolute inset-0 z-10 h-full w-full bg-white flex flex-col ${splitListPanelClass(showSplitView, listCollapse.collapsed)} search-list-panel lg:border-r lg:border-neutral-200 landscape:absolute landscape:w-full landscape:border-r-0`}
                    data-shown={!showViewToggle || shownView === 'list'}
                    data-settled={listReleased}>
                    {mountList && (
                        <PanelFadeIn>
                            {searchMode !== 'ai' && (
                                <SearchHeader
                                    t={t as any}
                                    filters={filters}
                                    properties={properties}
                                    near={mapCentre}
                                    onFilterChange={handleFilterChange}
                                    onSearch={handleSearch}
                                    onSelectSuggestion={handleSelectSuggestion}
                                />
                            )}
                            {isSearchError && <SearchErrorNotice onRetry={retrySearch} />}
                            <PropertyList {...propertyListProps} />
                        </PanelFadeIn>
                    )}
                    {/* The map is being let go before the list is built: the cards' shape, not a blank panel. */}
                    {listPending && <ListPendingSkeleton />}
                </div>


                {/* --- Right Panel: Map --- */}
                {/* On mobile/tablet: full-width behind list panel. On lg: 55% map, on xl+: 45% map, or all of it with the list folded away */}
                <div className={`h-full w-full ${splitMapPanelClass(showSplitView, listCollapse.collapsed)} lg:flex-shrink-0 relative z-0 overflow-hidden landscape:w-full`}>
                    <div
                        className="search-map-stage absolute inset-0 overflow-hidden"
                        data-shown={!showViewToggle || shownView === 'map'}
                    >
                        {/* The map veils itself until tiles and pins are drawn; while
                            it waits for the list to be let go, the same veil stands in,
                            so the hand-over shows one continuous loading state. */}
                        {mountMap && <MapComponent {...mapProps} busy={isLoadingProperties} />}
                        <MapLoadingVeil covered={mapPending} busy={mapPending} />
                    </div>

                    {showSplitView && (
                        <>
                            {/* The search box is in the list's header: folded away, the map gets its own. */}
                            <MapSearchDock
                                shown={listCollapse.collapsed}
                                onReset={handleResetFilters}
                                extras={<QuickFilterBar filters={filters} onFiltersChange={handleFiltersPatch} onResetAll={handleResetFilters} resultCount={isLoadingProperties ? null : matchCount} propertyTypes={SALE_QUICK_TYPES} />}
                            >
                                <SearchLocationBar
                                    filters={filters}
                                    properties={properties}
                                    near={mapCentre}
                                    onFilterChange={handleFilterChange}
                                    onSearch={handleSearch}
                                    onSelectSuggestion={handleSelectSuggestion}
                                    variant="mobile"
                                />
                            </MapSearchDock>
                            <ListCollapseTab
                                collapsed={listCollapse.collapsed}
                                onToggle={listCollapse.toggle}
                                count={isLoadingProperties ? null : matchCount}
                            />
                        </>
                    )}

                    {/* Draw hint banner - shown when navigating from explore cities */}
                    {showDrawHint && !isDrawing && !drawnBounds && (
                        <div className="absolute top-20 lg:top-[calc(var(--map-dock-h,0px)+1rem)] left-4 right-4 lg:left-auto lg:right-auto lg:left-1/2 lg:-translate-x-1/2 z-[1002] animate-fade-in">
                            <div
                                className="bg-primary text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3"
                                style={{
                                    boxShadow: '0 8px 32px rgba(2, 82, 205, 0.35)',
                                }}
                            >
                                <div className="flex-shrink-0 w-10 h-10 bg-white/95 rounded-lg flex items-center justify-center">
                                    <SoftIcon name="pencil" className="w-7 h-7" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    {/* Second argument is the English fallback: without it a
                                        key missing from every locale renders as its own path,
                                        which is what this hint was showing on the map. */}
                                    <p className="text-sm font-semibold">
                                        {t('search:map.drawHint.title', 'Draw your own area')}
                                    </p>
                                    <p className="text-xs text-white/80">
                                        {t('search:map.drawHint.subtitle', 'Trace a shape on the map to search only inside it')}
                                    </p>
                                </div>
                                <button
                                    onClick={() => setShowDrawHint(false)}
                                    className="flex-shrink-0 p-1.5 hover:bg-white/20 rounded-full transition-colors"
                                    aria-label={t('search:map.drawHint.dismiss', 'Dismiss hint')}
                                >
                                    <XMarkIcon className="w-5 h-5 text-white" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* --- Mobile/Tablet View Overlays --- */}
                {showViewToggle && !isFiltersOpen && (
                    <>
                        {/* Mobile-only: floating search bar overlay (tablet uses SearchHeader instead) */}
                        {isMobile && (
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
                                <div ref={searchWrapperRef} className="pointer-events-auto w-full space-y-2">
                                    <div
                                        className="w-full bg-white/60 backdrop-blur-md rounded-full p-1 flex items-center gap-0.5 sm:gap-1 border border-white/40"
                                        style={{
                                            boxShadow: '0 8px 32px rgba(31, 38, 135, 0.15), inset 0 0 20px rgba(255, 255, 255, 0.3)',
                                        }}
                                    >
                                        <button
                                            onClick={onToggleSidebar}
                                            className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
                                            aria-label={t('search:ui.searchPage.openMenu', 'Open menu')}
                                        >
                                            <Bars3Icon className="w-6 h-6 text-neutral-800"/>
                                        </button>
                                        <SearchLocationBar
                                            filters={filters}
                                            properties={properties}
                                            near={mapCentre}
                                            onFilterChange={handleFilterChange}
                                            onSearch={handleSearch}
                                            onSelectSuggestion={handleSelectSuggestion}
                                            variant="mobile"
                                        />
                                        <button
                                            onClick={() => updateSearchPageState({ isFiltersOpen: true })}
                                            className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
                                            aria-label={t('search:ui.searchPage.openFilters', 'Open filters')}
                                        >
                                            <AdjustmentsHorizontalIcon className="w-6 h-6 text-neutral-800"/>
                                        </button>
                                        {isAuthenticated && currentUser && (
                                            <button
                                                onClick={() => navigate(paths.account())}
                                                className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50 mr-0.5"
                                                aria-label={t('search:ui.searchPage.myAccount', 'My account')}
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

                        {/* Floating List/Map toggle - shows on both mobile and tablet (Zillow-style) */}
                        <div className="absolute bottom-28 xs:bottom-32 sm:bottom-28 md:bottom-6 landscape:bottom-16 left-0 right-0 z-[100] p-3 sm:p-4 landscape:p-2 pointer-events-none flex justify-center" style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)' }}>
                            {/* Map hint tooltip - positioned to point at Map button */}
                            {showMapHint && (
                                <div className="absolute bottom-full right-1/2 translate-x-[70%] mb-2 pointer-events-auto ">
                                    <div className="relative bg-primary text-white px-3 py-1.5 rounded-lg shadow-lg text-xs font-medium whitespace-nowrap">
                                        <span>{t('search:ui.searchPage.tapMap', 'Tap "Map"')}</span>
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-6 border-transparent border-t-primary"></div>
                                    </div>
                                </div>
                            )}
                            <div className="pointer-events-auto mx-auto w-fit" role="tablist" aria-label={t('search:ui.searchPage.viewToggle', 'View toggle')}>
                                <LiquidGlassSwitch
                                    options={[
                                        { value: 'list', label: 'List', icon: <Squares2x2Icon className="w-full h-full" /> },
                                        { value: 'map', label: 'Map', icon: <MapIcon className="w-full h-full" /> },
                                    ]}
                                    value={shownView}
                                    onChange={(val) => {
                                        beginSwitch();
                                        updateSearchPageState({ mobileView: val as 'list' | 'map' });
                                        if (val === 'map') setShowMapHint(false);
                                    }}
                                    size="md"
                                />
                            </div>
                        </div>
                    </>
                )}
            </div>

            {(isMobile || isTablet) && isFiltersOpen && (
                <div className="fixed inset-0 z-[1100] flex flex-col">
                    {/* z-[1100]: a full-screen sheet, so above the sidebar rail (50) and the floating header (1001); below the menu drawer (1300) and dialogs (5000+). */}
                    <div className="absolute inset-0 bg-black/50" onClick={() => updateSearchPageState({ isFiltersOpen: false })}></div>
                    <div className="relative w-full h-full" onClick={(e) => { e.stopPropagation(); updateSearchPageState({ isFiltersOpen: false }); }}>
                        <div className="absolute inset-0 bg-white" onClick={e => e.stopPropagation()}>
                             <SearchMobileFilters
                                onClose={() => updateSearchPageState({ isFiltersOpen: false })}
                                propertyListProps={propertyListProps}
                                localFilters={localFilters}
                                onLocalFilterChange={handleLocalFilterChange}
                                onReset={handleResetFilters}
                                onSave={() => handleSaveSearch(false)}
                                isSaving={isSaving}
                                onApply={handleApplyFiltersFromModal}
                                searchMode={searchMode}
                                t={t}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SearchPage;
