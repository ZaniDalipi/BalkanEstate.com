import { useMemo, useState } from 'react';
import type { Property } from '@/src/shared/types/models';
import { filterPropertiesByQuery, parseSearchTerms } from '../../../domain/propertySearch';
import { listingTypeCounts, ofListingType, type ListingTypeFilter } from '../../../domain/agentListings';

/** The listings tab's search and sale/rent filter, and the three lists they leave. */
export function useListingFilters(active: Property[], sold: Property[], rented: Property[]) {
  const [listingTypeFilter, setListingTypeFilter] = useState<ListingTypeFilter>('all');
  const [listingSearch, setListingSearch] = useState('');
  // Terms are derived once per keystroke rather than per property.
  const searchTerms = useMemo(() => parseSearchTerms(listingSearch), [listingSearch]);

  // One source of truth: the count under the search box and the grids are the same lists.
  const visible = useMemo(() => ({
    active: filterPropertiesByQuery(ofListingType(active, listingTypeFilter), listingSearch),
    sold: filterPropertiesByQuery(ofListingType(sold, listingTypeFilter), listingSearch),
    rented: filterPropertiesByQuery(ofListingType(rented, listingTypeFilter), listingSearch),
  }), [active, sold, rented, listingTypeFilter, listingSearch]);

  return {
    listingTypeFilter, setListingTypeFilter, listingSearch, setListingSearch,
    isSearching: searchTerms.length > 0,
    visible,
    matchCount: visible.active.length + visible.sold.length + visible.rented.length,
    totalCount: active.length + sold.length + rented.length,
    typeCounts: listingTypeCounts([...active, ...sold, ...rented]),
    // Either control describes a different list, so every grid starts again at page one.
    resetKey: `${listingTypeFilter}|${listingSearch}`,
  };
}
