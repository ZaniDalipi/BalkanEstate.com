import { PUBLIC_STATUSES } from './searchConditions';

export interface ViewedListing {
  status?: string | null;
  propertyType?: string | null;
  villaApprovalStatus?: string | null;
  /** The seller's id, or the seller when populated. */
  sellerId?: unknown;
}

export interface Viewer {
  _id: unknown;
  role?: string;
}

const HIDDEN_VILLAS = ['pending', 'rejected'];
const ADMINS = ['admin', 'super_admin'];

const idOf = (seller: unknown): string => {
  const populated = seller as { _id?: unknown } | null | undefined;
  return String(populated?._id ?? seller ?? '');
};

/** The fields `isPublicListing` and `mayView` read. */
export const VISIBILITY_FIELDS = 'status propertyType villaApprovalStatus sellerId';

/** Drafts, listings awaiting review and luxury villas not yet approved are not public. */
export function isPublicListing({ status, propertyType, villaApprovalStatus }: ViewedListing): boolean {
  // Records from before the field existed are on the market.
  if (!PUBLIC_STATUSES.includes(status ?? 'active')) return false;
  return propertyType !== 'luxury-villa' || !HIDDEN_VILLAS.includes(villaApprovalStatus ?? '');
}

/** What is not public is shown to its seller and to admins only. */
export function mayView(listing: ViewedListing, viewer?: Viewer | null): boolean {
  if (isPublicListing(listing)) return true;
  if (!viewer) return false;
  return ADMINS.includes(viewer.role ?? '') || idOf(listing.sellerId) === String(viewer._id);
}
