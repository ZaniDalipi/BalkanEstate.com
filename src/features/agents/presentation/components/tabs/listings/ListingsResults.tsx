import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { PropertyCardSkeleton } from '@/src/features/property-details';
import PaginatedListingGrid from './PaginatedListingGrid';

interface Props {
  visible: { active: Property[]; sold: Property[]; rented: Property[] };
  loading: boolean;
  isSearching: boolean;
  resetKey: string;
  onClearSearch: () => void;
}

/** The active, sold and rented grids (placeholders while loading; a "no match" answer for a search). */
const ListingsResults: React.FC<Props> = ({ visible, loading, isSearching, resetKey, onClearSearch }) => {
  const { t } = useTranslation(['agents']);
  const { active: filteredActive, sold: filteredSold, rented: filteredRented } = visible;
  // A search that matches nothing needs its own answer: the "no listings"
  // copy below reads as if the agent has none at all.
  if (isSearching && filteredActive.length + filteredSold.length + filteredRented.length === 0) {
    return (
    <div className="text-center py-12 bg-gray-50 rounded-2xl">
        <p className="text-gray-900 font-medium">
            {t('profilePage.listingsTab.noMatches', 'No properties match your search')}
        </p>
        <p className="text-gray-500 text-sm mt-1">
            {t('profilePage.listingsTab.noMatchesHint', 'Try a city, a property type, or part of the title.')}
        </p>
        <button
            type="button"
            onClick={onClearSearch}
            className="mt-4 px-4 py-2 rounded-full bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors"
        >
            {t('profilePage.listingsTab.clearSearch', 'Clear search')}
        </button>
    </div>
    );
  }
  return (
    <>
        {loading ? (
            <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('profilePage.listingsTab.activeListings')}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 md:gap-6 lg:gap-8">
                    <PropertyCardSkeleton />
                    <PropertyCardSkeleton />
                </div>
            </div>
        ) : filteredActive.length > 0 ? (
            <PaginatedListingGrid
                heading={`${t('profilePage.listingsTab.activeListings')} (${filteredActive.length})`}
                items={filteredActive}
                resetKey={resetKey}
            />
        ) : filteredSold.length === 0 && filteredRented.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-2xl">
                <p className="text-gray-500">{t('profilePage.listingsTab.noListings', 'No listings available')}</p>
            </div>
        ) : null}

        {filteredSold.length > 0 && (
            <PaginatedListingGrid
                heading={`${t('profilePage.listingsTab.soldProperties')} (${filteredSold.length})`}
                items={filteredSold}
                badge={{ label: t('profilePage.listingsTab.soldBadge'), className: 'bg-red-600' }}
                resetKey={resetKey}
            />
        )}

        {filteredRented.length > 0 && (
            <PaginatedListingGrid
                heading={`${t('profilePage.listingsTab.rentedProperties', 'Rented Properties')} (${filteredRented.length})`}
                items={filteredRented}
                badge={{ label: t('profilePage.listingsTab.rentedBadge', 'RENTED'), className: 'bg-orange-600' }}
                resetKey={resetKey}
            />
        )}
    </>
  );
};

export default ListingsResults;
