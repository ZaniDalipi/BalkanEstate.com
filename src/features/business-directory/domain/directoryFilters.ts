/**
 * The directory's list: which tab asks for which listing type, the request's
 * filters, the hero's popular categories and the counts in the stats bar.
 */
import { BUSINESS_CATEGORIES, type BusinessListing, type BusinessListingFilters, type ListingType } from '@/src/shared/types/businessListing.types';
import { categoryFilters } from './categoryChoices';

export type DirectoryTab = 'all' | 'businesses' | 'individuals' | 'mine';

/** Results per page. */
export const DIRECTORY_PAGE_SIZE = 20;

export function listingTypeForTab(tab: DirectoryTab): ListingType | undefined {
  if (tab === 'businesses') return 'business';
  if (tab === 'individuals') return 'individual';
  return undefined;
}

/** The list request for the chosen tab, category ('' all, a key, or `custom:<name>`), search and page. */
export const directoryFilters = (tab: DirectoryTab, category: string, search: string, page: number): BusinessListingFilters => ({
  search: search || undefined,
  ...categoryFilters(category),
  listingType: listingTypeForTab(tab),
  page,
  limit: DIRECTORY_PAGE_SIZE,
});

const POPULAR = ['construction', 'renovation', 'cleaning', 'moving', 'architecture', 'plumbing'];
/** The categories offered under the search box. */
export const POPULAR_CATEGORIES = BUSINESS_CATEGORIES.filter(c => POPULAR.includes(c));

export interface DirectoryStats {
  businesses: number;
  individuals: number;
  categories: number;
}

/** Counts of the listings on screen. */
export function directoryStats(listings: BusinessListing[]): DirectoryStats {
  return {
    businesses: listings.filter(l => l.listingType === 'business').length,
    individuals: listings.filter(l => l.listingType === 'individual').length,
    categories: new Set(listings.map(l => l.category)).size,
  };
}
