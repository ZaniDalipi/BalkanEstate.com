import React from 'react';
import { useTranslation } from 'react-i18next';
import { LazyMap as MapComponent } from '@/src/features/map';
import { ListCollapseTab, MapSearchDock, QuickFilterBar, splitMapPanelClass, type useSplitPanels } from '@/src/features/search';
import VillaLocationBar from '../VillaLocationBar';
import type { VillaSearchState } from './villaPageTypes';

interface VillaMapPanelProps {
    search: VillaSearchState;
    showViewToggle: boolean;
    listCollapse: ReturnType<typeof useSplitPanels>['listCollapse'];
    mountMap: boolean;
    mapProps: React.ComponentProps<typeof MapComponent>;
}

/**
 * The map side: the map itself (built at idle when off screen), the search box
 * and list tab when the list is folded away, and the pin colour key for the
 * markets that can appear.
 */
const VillaMapPanel: React.FC<VillaMapPanelProps> = ({ search, showViewToggle, listCollapse, mountMap, mapProps }) => {
    const { t } = useTranslation(['villas', 'search', 'common']);
    const { mobileView, handleResetFilters, filters, villaProperties, handleFilterChange, handleFiltersPatch, handleSuggestionClick, handleSearch, isLoading, listProperties, listingMode } = search;

    return (
        <>
            {/* Right Panel: Map */}
            <div className={`h-full w-full ${splitMapPanelClass(!showViewToggle, listCollapse.collapsed)} lg:flex-shrink-0 relative z-0 overflow-hidden landscape:w-full`}>
                <div
                    className="search-map-stage absolute inset-0 overflow-hidden"
                    data-shown={!showViewToggle || mobileView === 'map'}
                >
                    {mountMap && <MapComponent {...mapProps} />}
                </div>

                {!showViewToggle && (
                    <>
                        {/* The search box is in the list's header: folded away, the map gets its own. */}
                        <MapSearchDock
                            shown={listCollapse.collapsed}
                            onReset={handleResetFilters}
                            extras={<QuickFilterBar filters={filters} onFiltersChange={handleFiltersPatch} onResetAll={handleResetFilters} resultCount={isLoading ? null : listProperties.length} propertyTypes={null} />}
                        >
                            <div className="flex-1 min-w-0">
                                <VillaLocationBar
                                    query={filters.query}
                                    properties={villaProperties}
                                    onQueryChange={(value) => handleFilterChange('query', value)}
                                    onSelectSuggestion={handleSuggestionClick}
                                    onSearch={handleSearch}
                                    variant="mobile"
                                />
                            </div>
                        </MapSearchDock>
                        <ListCollapseTab
                            collapsed={listCollapse.collapsed}
                            onToggle={listCollapse.toggle}
                            count={isLoading ? null : listProperties.length}
                        />
                    </>
                )}
                {/* Pin colour key — gold = for rent, emerald = for sale */}
                {listProperties.length > 0 && (
                    <div className="absolute bottom-4 left-4 z-[500] pointer-events-none">
                        <div
                            className="flex items-center gap-3 rounded-full px-3 py-1.5 text-[11px] font-semibold text-neutral-700 border border-black/[0.06] shadow-sm"
                            style={{ background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(12px) saturate(160%)', WebkitBackdropFilter: 'blur(12px) saturate(160%)' }}
                        >
                            {/* Only the key(s) that can actually appear for
                                the current market — a "For Sale" legend on a
                                rentals-only map explains nothing. */}
                            {listingMode !== 'sale' && (
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-full ring-1 ring-white shadow-sm" style={{ background: 'var(--color-villa-gold)' }} />
                                    {t('villas:filters.forRent', 'For Rent')}
                                </span>
                            )}
                            {listingMode !== 'rent' && (
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-full ring-1 ring-white shadow-sm" style={{ background: '#10B981' }} />
                                    {t('villas:filters.forSale', 'For Sale')}
                                </span>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};

export default VillaMapPanel;
