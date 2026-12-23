/** An archived (deleted, sold or rented) listing as the admin archive lists it. */

export type ArchiveReason = 'deleted' | 'sold' | 'rented';
export type ArchiveDeletedBy = 'owner' | 'admin' | 'agency';

export interface ArchivedListing {
  _id: string;
  originalPropertyId: string;
  title?: string;
  archiveReason: ArchiveReason;
  archivedAt: string;
  deletedBy?: { kind: ArchiveDeletedBy; userId?: string; name?: string; email?: string };
  previousStatus?: string;
  sellerName: string;
  sellerEmail: string;
  createdByAgencyName?: string;
  listingType: 'sale' | 'rent';
  price: number;
  salePrice?: number;
  address: string;
  city: string;
  country: string;
  propertyType: string;
  beds?: number;
  baths?: number;
  sqft?: number;
  description?: string;
  thumbnailUrl?: string;
  mediaPurgedAt?: string;
  totalViews: number;
  totalSaves: number;
  daysOnMarket: number;
  originalCreatedAt: string;
}

export interface ArchivedListingPage {
  listings: ArchivedListing[];
  total: number;
  page: number;
  pages: number;
  counts: Record<ArchiveReason, number>;
}

export interface ArchiveListParams {
  reason?: ArchiveReason;
  deletedBy?: ArchiveDeletedBy;
  search?: string;
  page: number;
}
