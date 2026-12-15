import type { Property } from '@/src/shared/types';

export const MY_LISTINGS_PAGE_SIZE = 20;

export interface MyListingsFilters {
  status?: string;
  listingType?: 'sale' | 'rent';
  role?: 'agent' | 'private_seller';
  search?: string;
}

export interface MyListingsCounts {
  all: number;
  sale: number;
  rent: number;
  private_seller: number;
  agent: number;
}

export interface MyListingsPage {
  properties: Property[];
  total: number;
  hasMore: boolean;
  /** Counts across all of the user's listings; only on the first page (offset 0) */
  counts?: MyListingsCounts;
}

export const EMPTY_MY_LISTINGS_COUNTS: MyListingsCounts = { all: 0, sale: 0, rent: 0, private_seller: 0, agent: 0 };

/** Whether a loaded listing still belongs to the server's result for these filters */
export const matchesMyListingsFilters = (p: Property, f: MyListingsFilters) =>
  (!f.status || f.status === 'all' || p.status === f.status) &&
  (!f.role || p.createdAsRole === f.role) &&
  (!f.listingType || (p.listingType || 'sale') === f.listingType);

/** Where the next chunk starts: after the loaded listings that still match the filters. */
export const nextMyListingsOffset = (lastPage: MyListingsPage, pages: MyListingsPage[], filters: MyListingsFilters) =>
  lastPage.hasMore
    ? pages.reduce((n, page) => n + page.properties.filter(p => matchesMyListingsFilters(p, filters)).length, 0)
    : undefined;

/** The loaded chunks as one list, each listing once. */
export function mergeMyListingsPages(pages: MyListingsPage[]): Property[] {
  const seen = new Set<string>();
  const result: Property[] = [];
  for (const page of pages) {
    for (const p of page.properties) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        result.push(p);
      }
    }
  }
  return result;
}
