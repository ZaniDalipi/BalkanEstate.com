import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import type { RentalSearchState } from './rentalPageTypes';

/** The bar the results scroll under: the count, the place chip, Reset and sort. */
const RentalResultsBar: React.FC<{ search: RentalSearchState }> = ({ search }) => {
    const { t } = useTranslation(['rental', 'search', 'common']);
    const { listProperties, isSearchingLocation, filters, handleResetFilters, handleSortChange } = search;

    return (
        <>
            {/* Results count + location + sort bar */}
            <div className="sticky top-0 bg-white z-[100] border-b border-neutral-200">
                <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <p className="text-xs text-neutral-500 font-semibold flex-shrink-0 whitespace-nowrap">{t('search:resultsFound', { count: listProperties.length })}</p>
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
        </>
    );
};

export default RentalResultsBar;
