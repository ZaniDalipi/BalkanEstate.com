import React from 'react';
import { useTranslation } from 'react-i18next';
import { ListingTypePicture } from '@/src/shared/illustrations';
import type { ListingTypeFilter } from '../../../../domain/agentListings';

interface Props {
  counts: { all: number; sale: number; rent: number };
  listingTypeFilter: ListingTypeFilter;
  setListingTypeFilter: (filter: ListingTypeFilter) => void;
}

/** All / for sale / for rent, shown only when the agent has both kinds. */
const ListingTypeTabs: React.FC<Props> = ({ counts, listingTypeFilter, setListingTypeFilter }) => {
  const { t } = useTranslation(['agents']);
  if (!(counts.sale > 0 && counts.rent > 0)) return null;
  return (
    <div className="flex gap-2 mb-6">
        <button
            onClick={() => setListingTypeFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                listingTypeFilter === 'all' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
        >
            {t('profilePage.listingsTab.all', 'All')} ({counts.all})
        </button>
        <button
            onClick={() => setListingTypeFilter('sale')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                listingTypeFilter === 'sale' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
        >
            <ListingTypePicture type="sale" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('profilePage.listingsTab.forSale', 'For Sale')} ({counts.sale})
        </button>
        <button
            onClick={() => setListingTypeFilter('rent')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                listingTypeFilter === 'rent' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
        >
            <ListingTypePicture type="rent" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('profilePage.listingsTab.forRent', 'For Rent')} ({counts.rent})
        </button>
    </div>
  );
};

export default ListingTypeTabs;
