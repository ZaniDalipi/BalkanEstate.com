import type { BusinessListing } from '@/src/shared/types/businessListing.types';

/** A listing as the admin API returns it: owner may be missing and includes the email. */
export interface AdminBusinessListing extends Omit<BusinessListing, 'owner'> {
  _id: string;
  owner?: BusinessListing['owner'] & { email?: string };
}

/** The id the admin API answers to: `_id`, else `id`. */
export const listingIdOf = (l: AdminBusinessListing) => l._id || l.id;

/** The table's page request: 15 a page, with the search when there is one. */
export const businessListingPageParams = (page: number, search: string) =>
  new URLSearchParams({ page: String(page), limit: '15', ...(search && { search }) });
