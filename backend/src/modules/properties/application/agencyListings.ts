import { pagingOf } from '../../../utils/paging';
import { textPattern } from '../../directory';
import { placeSpellings } from '../../valuation';
import { agencyFigures, listingCounts, type AgencyListingFigures, type ListingCounts } from '../domain/agencyListingFigures';
import { agencyListingConditions, agencyListingSort } from '../domain/agencyListingSearch';
import { countAgencyListings, findAgencyListings, sumAgencyListings } from '../infrastructure/agencyListingRepository';
import { agencySellerIds } from '../infrastructure/agencySellers';
import { toListingCards } from './listingCards';

const PAGE = 20;
const MAX_PAGE = 50;

const patternOf = (word: string) => textPattern(word, placeSpellings);

/**
 * One page of an agency's listings as public cards, and how many match in every
 * status and kind; null when there is no such agency.
 */
export async function listAgencyListings(agencyId: string, asked: Record<string, unknown>) {
  const sellerIds = await agencySellerIds(agencyId);
  if (sellerIds.length === 0) return null;

  const { page, limit, skip } = pagingOf(asked, PAGE, MAX_PAGE);
  const status = (asked.status ?? 'active') as keyof ListingCounts;
  const kind = asked.listingType as 'sale' | 'rent' | undefined;
  const conditions = agencyListingConditions(asked, patternOf);
  const [listings, rows] = await Promise.all([
    findAgencyListings(sellerIds, [{ status }, ...(kind ? [{ listingType: kind }] : []), ...conditions], {
      sort: agencyListingSort(asked.sortBy), skip, limit,
    }),
    countAgencyListings(sellerIds, conditions),
  ]);

  const counts = listingCounts(rows);
  const total = kind ? counts[status][kind] : counts[status].sale + counts[status].rent;
  return {
    properties: await toListingCards(listings),
    counts,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

/** Counts, sales figures and map area of everything these sellers listed as agents. */
export const agencyListingFigures = async (sellerIds: readonly unknown[]): Promise<AgencyListingFigures> =>
  agencyFigures(await sumAgencyListings(sellerIds));
