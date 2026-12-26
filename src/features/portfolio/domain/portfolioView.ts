/** Which of the found listings are on screen: a status tab, for sale or for rent, and a page. Pure. */

import type { Property } from '@/types';
import { pageSlice } from './paging';

export const PORTFOLIO_STATUSES = ['active', 'sold', 'rented'] as const;
export const PORTFOLIO_TYPES = ['all', 'sale', 'rent'] as const;
export type PortfolioStatus = (typeof PORTFOLIO_STATUSES)[number];
export type PortfolioType = (typeof PORTFOLIO_TYPES)[number];

const dealOf = (property: Property): 'sale' | 'rent' => (property.listingType === 'rent' ? 'rent' : 'sale');
const ofType = (listings: readonly Property[], type: PortfolioType) =>
  type === 'all' ? listings : listings.filter((property) => dealOf(property) === type);

export interface PortfolioChoice {
  status: PortfolioStatus | null;
  type: PortfolioType;
  page: number;
}

export function portfolioView(all: readonly Property[], found: readonly Property[], { status, type, page }: PortfolioChoice, perPage: number) {
  const tabs = PORTFOLIO_STATUSES.map((name) => ({
    status: name,
    found: found.filter((property) => property.status === name),
    /** The agency or agent has none of these at all, searched for or not. */
    isEmpty: !all.some((property) => property.status === name),
  }));
  const tab = tabs.find((each) => each.status === status) ?? tabs.find((each) => each.found.length > 0) ?? tabs[0];
  const deals = new Set(all.map(dealOf));
  // A link may ask for rentals of someone who has none: then there is no chip to undo it with.
  const chosenType = deals.size > 1 ? type : 'all';

  return {
    status: tab.status,
    tabs: tabs.map((each) => ({ status: each.status, count: each.found.length, isEmpty: each.isEmpty })),
    type: chosenType,
    /** Null when everything is for sale, or everything is for rent. */
    types: deals.size > 1 ? { all: tab.found.length, sale: ofType(tab.found, 'sale').length, rent: ofType(tab.found, 'rent').length } : null,
    total: ofType(tab.found, chosenType).length,
    /** Another tab that does have matches, for when this one has none. */
    elsewhere: tabs.filter((each) => each !== tab && each.found.length > 0).map((each) => ({ status: each.status, count: each.found.length })),
    ...pageSlice(ofType(tab.found, chosenType), page, perPage),
  };
}

export type PortfolioView = ReturnType<typeof portfolioView>;
