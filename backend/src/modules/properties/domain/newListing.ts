import { spaceItemTotals, type SpaceItem } from '../../../shared/listing/spaceItems';
import { ALLOWED_PROPERTY_FIELDS } from './listingFields';

export type ListingRole = 'agent' | 'private_seller';

/** The parts of a seller that a listing copies. */
export interface ListingSeller {
  _id: unknown;
  name: string;
  email: string;
  role?: string;
  activeRole?: string;
  agencyName?: string;
  agencyId?: unknown;
  licenseNumber?: string;
}

const isListingRole = (value: unknown): value is ListingRole => value === 'agent' || value === 'private_seller';

/**
 * The role a listing is created under: the one picked in the form, else the
 * role the seller is using, else their main role. An agency agent may post
 * privately; the listing then does not appear on the agency page.
 */
export const listingRoleOf = (seller: ListingSeller, requested: unknown): ListingRole =>
  [requested, seller.activeRole, seller.role].find(isListingRole) ?? 'private_seller';

interface NewListing {
  body: Record<string, unknown>;
  spaceItems: SpaceItem[] | undefined;
  seller: ListingSeller;
  createdAsRole: ListingRole;
  coordinates: { lat?: number | null; lng?: number | null };
}

/** What is stored for a new listing: the fields a client may set, plus what the server knows itself. */
export const newListingData = ({ body, spaceItems, seller, createdAsRole, coordinates }: NewListing): Record<string, unknown> => {
  // Only listed fields are taken, so nobody can set isPromoted, views, saves, …
  const fields = Object.fromEntries(
    ALLOWED_PROPERTY_FIELDS.filter(field => body[field] !== undefined).map(field => [field, body[field]]),
  );

  return {
    ...fields,
    // The counts and areas follow the named spaces when those were sent.
    ...(spaceItems !== undefined && { spaceItems, ...spaceItemTotals(spaceItems) }),
    sellerId: String(seller._id),
    // Luxury villas publish immediately; admin review is optional curation
    // (an admin can still reject one, which hides it). Set server-side so a
    // client can never set this itself — villaApprovalStatus is deliberately
    // absent from ALLOWED_PROPERTY_FIELDS.
    ...(body.propertyType === 'luxury-villa' && { villaApprovalStatus: 'approved' }),
    createdByName: seller.name,
    createdByEmail: seller.email,
    createdAsRole,
    ...(createdAsRole === 'agent' && {
      createdByAgencyName: seller.agencyName,
      createdByAgencyId: seller.agencyId || undefined,
      createdByLicenseNumber: seller.licenseNumber,
    }),
    // The found position replaces the one from the browser
    ...(coordinates.lat && coordinates.lng && { lat: coordinates.lat, lng: coordinates.lng }),
  };
};
