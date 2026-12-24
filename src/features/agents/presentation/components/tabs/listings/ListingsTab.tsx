import React from 'react';
import type { Property } from '@/src/shared/types/models';
import { useListingFilters } from '../../../hooks/tabs/useListingFilters';
import ListingsSearchBar from './ListingsSearchBar';
import ListingTypeTabs from './ListingTypeTabs';
import ListingsResults from './ListingsResults';

interface Props {
  firstName: string;
  activeListings: Property[];
  soldProperties: Property[];
  rentedProperties: Property[];
  loading: boolean;
  onSearchAllProperties: () => void;
}

/** The agent's listings: searchable, filtered by sale or rent, in paged grids. */
const ListingsTab: React.FC<Props> = ({ firstName, activeListings, soldProperties, rentedProperties, loading, onSearchAllProperties }) => {
  const f = useListingFilters(activeListings, soldProperties, rentedProperties);
  return (
    <div className="space-y-8">
      <ListingsSearchBar
        firstName={firstName}
        activeCount={activeListings.length}
        soldCount={soldProperties.length}
        rentedCount={rentedProperties.length}
        listingSearch={f.listingSearch}
        setListingSearch={f.setListingSearch}
        isSearching={f.isSearching}
        matchCount={f.matchCount}
        totalCount={f.totalCount}
        onSearchAllProperties={onSearchAllProperties}
      />
      <ListingTypeTabs counts={f.typeCounts} listingTypeFilter={f.listingTypeFilter} setListingTypeFilter={f.setListingTypeFilter} />
      <ListingsResults
        visible={f.visible}
        loading={loading}
        isSearching={f.isSearching}
        resetKey={f.resetKey}
        onClearSearch={() => f.setListingSearch('')}
      />
    </div>
  );
};

export default ListingsTab;
