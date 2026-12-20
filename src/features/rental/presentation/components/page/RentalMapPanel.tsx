import React from 'react';
import { useTranslation } from 'react-i18next';
import { LazyMap as MapComponent } from '@/src/features/map';
import { ListCollapseTab, MapSearchDock, QuickFilterBar, RENTAL_QUICK_TYPES, UniversalSearchBox, splitMapPanelClass, type useSplitPanels } from '@/src/features/search';
import type { RentalSearchState } from './rentalPageTypes';

interface RentalMapPanelProps {
    search: RentalSearchState;
    showSplitView: boolean;
    listCollapse: ReturnType<typeof useSplitPanels>['listCollapse'];
    mountMap: boolean;
    mapProps: React.ComponentProps<typeof MapComponent>;
}

/** The map side: the map (built at idle when off screen), and the search box and list tab when the list is folded away. */
const RentalMapPanel: React.FC<RentalMapPanelProps> = ({ search, showSplitView, listCollapse, mountMap, mapProps }) => {
    const { t } = useTranslation(['rental', 'search', 'common']);
    const { mobileView, handleResetFilters, filters, handleFilterChange, handleFiltersPatch, handleSelectSuggestion, handleSearch, rentalProperties, mapCentre, isLoading, listProperties } = search;
    const showViewToggle = !showSplitView;

    return (
        <>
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
                            extras={<QuickFilterBar filters={filters} onFiltersChange={handleFiltersPatch} onResetAll={handleResetFilters} resultCount={isLoading ? null : listProperties.length} propertyTypes={RENTAL_QUICK_TYPES} />}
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
                            count={isLoading ? null : listProperties.length}
                        />
                    </>
                )}
            </div>
        </>
    );
};

export default RentalMapPanel;
