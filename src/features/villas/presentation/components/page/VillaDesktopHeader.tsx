import React from 'react';
import { useTranslation } from 'react-i18next';
import CollapsibleFilterPanel from '@/src/shared/components/CollapsibleFilterPanel';
import { Button } from '@/components/ui/liquid-glass-button';
import { NavPicture } from '@/src/shared/illustrations';
import VillaFilters from '../VillaFilters';
import VillaLocationBar from '../VillaLocationBar';
import type { VillaSearchState } from './villaPageTypes';

interface VillaDesktopHeaderProps {
    search: VillaSearchState;
    tuckListChrome: boolean;
    isTablet: boolean;
    minResultPrice: number | null;
    activeFilterCount: number;
    isDesktopFiltersCollapsed: boolean;
    onToggleDesktopFilters: () => void;
    onListVilla: () => void;
}

/** The list's sticky header on desktop: brand and counts, the search box, the filters and their actions. */
const VillaDesktopHeader: React.FC<VillaDesktopHeaderProps> = ({
    search, tuckListChrome, isTablet, minResultPrice, activeFilterCount, isDesktopFiltersCollapsed, onToggleDesktopFilters, onListVilla,
}) => {
    const { t } = useTranslation(['villas', 'search', 'common']);
    const {
        listProperties, listingMode, filters, villaProperties, handleFilterChange, handleSuggestionClick, handleSearch,
        handleResetFilters, handleSaveSearchArea, isSaving,
    } = search;
    const hasActiveFilters = activeFilterCount > 0;

    return (
        <>
            {/* Desktop header — sticky, new 3-tier design.
                Above the results bar's z-[100], not because the two
                ever overlap — the bar sticks to the top of the scroll
                container below this — but because the search box's
                suggestion list hangs out of this header and down over
                it. `sticky` + a z-index makes this header a stacking
                context, so the dropdown's own z-index is confined to
                it: at z-20 the whole subtree painted under the bar, and
                the bar cut a white stripe through the suggestions. */}
            <div className={`hidden ${tuckListChrome || isTablet ? '' : 'lg:block'} sticky top-0 z-[110]`}>

                {/* Tier 1: Soft liquid-glass brand bar — frosted white, hairline edge */}
                <div
                    className="relative flex items-center justify-between px-4 border-b border-black/[0.06]"
                    style={{ height: '56px', background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}
                >
                    {/* Left: brand + stats */}
                    <div className="flex items-center gap-2.5 min-w-0">
                        <NavPicture name="villas" className="w-7 h-7 flex-shrink-0" />
                        <span className="text-neutral-900 font-semibold text-base tracking-[-0.01em] flex-shrink-0">
                            {t('villas:title', 'Luxury Villas')}
                        </span>
                        {listProperties.length > 0 && (
                            <>
                                <span className="text-neutral-300 text-sm flex-shrink-0">·</span>
                                <span className="text-neutral-500 text-sm flex-shrink-0">
                                    {listProperties.length} {listProperties.length === 1 ? t('villas:villa', 'villa') : t('villas:villas', 'villas')}
                                </span>
                                {minResultPrice != null && (
                                    <>
                                        <span className="text-neutral-300 text-sm flex-shrink-0">·</span>
                                        <span className="text-sm flex-shrink-0 font-medium" style={{ color: 'var(--color-villa-gold-deep)' }}>
                                            {listingMode === 'rent'
                                                ? t('villas:fromPerNight', 'from {{price}}/night', { price: `€${minResultPrice.toLocaleString()}` })
                                                : t('villas:fromPrice', 'from {{price}}', { price: `€${minResultPrice.toLocaleString()}` })}
                                        </span>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                    {/* Right: List Your Villa CTA */}
                    <button
                        onClick={onListVilla}
                        className="flex-shrink-0 ml-4 h-8 px-3.5 rounded-xl text-xs font-semibold text-white bg-primary hover:bg-primary-dark transition-colors active:scale-95 shadow-sm"
                    >
                        + {t('villas:createListing', 'List Your Villa')}
                    </button>
                </div>

                {/* Tier 2: Search bar — 44px */}
                <div
                    className="flex items-center px-4"
                    style={{ height: '44px', background: 'rgba(255,255,255,0.9)', borderBottom: '1px solid rgba(0,0,0,0.06)' }}
                >
                    <VillaLocationBar
                        query={filters.query}
                        properties={villaProperties}
                        onQueryChange={(value) => handleFilterChange('query', value)}
                        onSelectSuggestion={handleSuggestionClick}
                        onSearch={handleSearch}
                        variant="desktop"
                    />
                </div>

                {/* Tier 3: VillaFilters compact chip row — ~52px */}
                <div style={{ background: '#FFFFFF', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                    <CollapsibleFilterPanel
                        id="villa-desktop-filter-panel"
                        collapsed={isDesktopFiltersCollapsed}
                        onToggle={onToggleDesktopFilters}
                        activeCount={activeFilterCount}
                    >
                        <VillaFilters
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
                        {hasActiveFilters && (
                            <button onClick={handleResetFilters} className="text-[11px] text-gray-400 hover:text-gray-600 py-1.5 transition-colors whitespace-nowrap">
                                {t('villas:filters.reset', 'Reset')}
                            </button>
                        )}
                        <button
                            onClick={handleSaveSearchArea}
                            disabled={isSaving}
                            className="text-[11px] text-primary hover:text-primary-dark py-1.5 px-2 border border-primary/30 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                        >
                            {isSaving ? t('search:saving', 'Saving...') : t('search:saveSearch', 'Save Search')}
                        </button>
                        <Button variant="cool" size="sm" onClick={() => handleSearch()} className="text-xs font-semibold whitespace-nowrap rounded-xl">
                            {t('search:searchButton', 'Search')}
                        </Button>
                    </div>
                </div>
            </div>
        </>
    );
};

export default VillaDesktopHeader;
