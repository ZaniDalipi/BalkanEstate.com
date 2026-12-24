import React from 'react';
import { useTranslation } from 'react-i18next';
import { MagnifyingGlassIcon } from '@/src/shared/icons';

interface Props {
  firstName: string;
  activeCount: number;
  soldCount: number;
  rentedCount: number;
  listingSearch: string;
  setListingSearch: (value: string) => void;
  isSearching: boolean;
  matchCount: number;
  totalCount: number;
  onSearchAllProperties: () => void;
}

/** The listings tab's heading with its counts, and the search over this agent's listings. */
const ListingsSearchBar: React.FC<Props> = ({
  firstName, activeCount, soldCount, rentedCount, listingSearch, setListingSearch, isSearching, matchCount, totalCount, onSearchAllProperties,
}) => {
  const { t } = useTranslation(['agents']);
  return (
    <>
    <div className="flex items-center justify-between">
        <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
                {t('profilePage.listingsTab.properties', { name: firstName })}
            </h2>
            <p className="text-gray-600">
                {t('profilePage.listingsTab.activeListingsCount', { active: activeCount, sold: soldCount })}
                {rentedCount > 0 && ` · ${rentedCount} ${t('profilePage.listingsTab.rentedLabel', 'Rented')}`}
            </p>
        </div>
        <button
            onClick={onSearchAllProperties}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold"
        >
            <MagnifyingGlassIcon className="w-5 h-5" />
            {t('profilePage.listingsTab.searchAllProperties')}
        </button>
    </div>

    {/* Search this agent's listings. Filters in place — the
        "Search all properties" link above is the way out to
        the global search. */}
    <div className="relative">
        <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
            type="search"
            value={listingSearch}
            onChange={(e) => setListingSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setListingSearch(''); }}
            maxLength={200}
            placeholder={t('profilePage.listingsTab.searchPlaceholder', 'Search by title, city, address or ID')}
            aria-label={t('profilePage.listingsTab.searchLabel', "Search this agent's properties")}
            /* The native search cancel button is hidden: the
               field already has one that matches the app. */
            className="w-full h-11 pl-11 pr-11 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-colors [&::-webkit-search-cancel-button]:appearance-none"
        />
        {listingSearch.length > 0 && (
            <button
                type="button"
                onClick={() => setListingSearch('')}
                aria-label={t('profilePage.listingsTab.clearSearch', 'Clear search')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
                <span aria-hidden="true" className="text-lg leading-none">&times;</span>
            </button>
        )}
    </div>
    {isSearching && (
        <p className="mt-2 text-xs text-gray-500" role="status" aria-live="polite">
            {t('profilePage.listingsTab.searchResults', {
                matches: matchCount,
                total: totalCount,
                defaultValue: 'Showing {{matches}} of {{total}} properties',
            })}
        </p>
    )}
    </>
  );
};

export default ListingsSearchBar;
