import React from 'react';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { useTranslation } from 'react-i18next';
import ListingStatusToggle from '@/src/shared/components/ui/ListingStatusToggle';
import { XMarkIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import VillaListingModeToggle from '../VillaListingModeToggle';
import type { StatusOptionLabels, VillaSearchState } from './villaPageTypes';

interface VillaResultsBarProps {
    search: VillaSearchState;
    minResultPrice: number | null;
    hasActiveFilters: boolean;
    statusOptionLabels: StatusOptionLabels;
}

/**
 * The bar the results scroll under: the count (a short live region), the
 * place and country chips, Reset and sort, and on desktop the market and
 * status toggles.
 */
const VillaResultsBar: React.FC<VillaResultsBarProps> = ({ search, minResultPrice, hasActiveFilters, statusOptionLabels }) => {
    const { t } = useTranslation(['villas', 'search', 'common']);
    const {
        listProperties, matchCount, isSearchingLocation, filters, handleFilterChange, listingMode, handleResetFilters, handleSortChange,
        handleListingModeChange,
    } = search;

    return (
        <>
            {/* Results bar */}
            <div className="sticky top-0 bg-white border-b border-gray-100 z-[100]">
                {/* flex-wrap, and the market toggle takes a row of
                    its own below 1024px. Once the toggle grew to a
                    44px touch target it no longer fitted beside the
                    count and the sort dropdown on a 390px screen —
                    it kept its width (the labels cannot wrap) and
                    slid underneath the sort control. */}
                <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    {/* Left: count + active filter chips */}
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        {/* The live region is this short count, not
                            the whole list — announcing every card on
                            each filter change is unusable. */}
                        <p className="text-xs font-semibold text-gray-700 flex-shrink-0 whitespace-nowrap" role="status" aria-live="polite" aria-atomic="true">
                            {matchCount}{' '}
                            <span className="text-gray-400 font-normal">
                                {t('villas:exclusiveVillas', 'exclusive villas')}
                            </span>
                        </p>
                        {isSearchingLocation && (
                            <span className="animate-spin rounded-full h-3 w-3 border-b-2 border-[var(--color-primary)] flex-shrink-0" aria-hidden="true" />
                        )}
                        {filters.query && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-villa-gold-bright)]/10 text-[var(--color-primary)] text-[11px] font-medium max-w-[140px]">
                                <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
                                <span className="truncate">{filters.query}</span>
                                <button
                                    onClick={() => handleFilterChange('query', '')}
                                    className="flex-shrink-0 hover:text-red-400 transition-colors"
                                    aria-label={t('common:aria.clearSearch')}
                                >
                                    <XMarkIcon className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        {filters.country && filters.country !== 'any' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-villa-gold-bright)]/10 text-[var(--color-primary)] text-[11px] font-medium">
                                <span>{BALKAN_COUNTRIES[filters.country]?.name ?? filters.country}</span>
                                <button
                                    onClick={() => handleFilterChange('country', 'any')}
                                    className="flex-shrink-0 hover:text-red-400 transition-colors"
                                    aria-label={t('common:aria.clearFilter', 'Clear country filter')}
                                >
                                    <XMarkIcon className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                        {minResultPrice != null && listProperties.length > 0 && listingMode === 'rent' && (
                            <span className="hidden sm:inline text-[11px] text-gray-400 flex-shrink-0">
                                {t('villas:fromPerNight', 'from {{price}}/night', { price: `€${minResultPrice.toLocaleString()}` })}
                            </span>
                        )}
                    </div>

                    {/* Right: reset + sort */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {hasActiveFilters && (
                            <button
                                onClick={handleResetFilters}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 text-red-500 text-[11px] font-semibold hover:bg-red-100 transition-colors"
                            >
                                <XMarkIcon className="w-3 h-3" />
                                {t('common:reset', 'Reset')}
                            </button>
                        )}
                        <div className="relative z-[101]">
                            <select
                                value={filters.sortBy || 'newest'}
                                onChange={(e) => handleSortChange(e.target.value)}
                                aria-label={t('search:filters.sortBy', 'Sort properties by')}
                                className="block max-w-[9.5rem] truncate text-xs bg-white border border-gray-200 rounded-xl text-gray-700 px-3 py-1.5 pr-7 focus:outline-none focus:border-[var(--color-primary)]/40 focus:ring-1 focus:ring-[var(--color-primary)]/20 transition-all appearance-none"
                            >
                                <option value="newest">{t('search:sort.newest')}</option>
                                <option value="oldest">{t('search:sort.oldest')}</option>
                                <option value="price_asc">{t('search:sort.priceAsc')}</option>
                                <option value="price_desc">{t('search:sort.priceDesc')}</option>
                                <option value="beds_desc">{t('search:sort.bedsDesc')}</option>
                                <option value="sqft_desc">{t('search:sort.areaDesc')}</option>
                                <option value="featured">{t('search:sort.featured')}</option>
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                                <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                                    <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    {/* Market and status toggles — desktop only.
                        On phones and tablets they live in the
                        filter sheet: two full-width rows here
                        pushed the first card half off screen. */}
                    <div className="hidden lg:block">
                        <VillaListingModeToggle
                            mode={listingMode}
                            onChange={handleListingModeChange}
                        />
                    </div>

                    {/* Status toggle — sold and let villas stay as
                        the price history of their area. */}
                    <ListingStatusToggle
                        value={filters.saleStatus}
                        onChange={(value) => handleFilterChange('saleStatus', value)}
                        label={t('villas:filters.status', 'Show')}
                        showLabel={false}
                        className="hidden lg:block"
                        optionLabels={statusOptionLabels}
                    />
                </div>
            </div>
        </>
    );
};

export default VillaResultsBar;
