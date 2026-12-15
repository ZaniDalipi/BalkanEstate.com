import type { ViewingStatusFilter } from '../domain/viewingRequest';

/** Query keys of the seller's viewing requests. */
export const viewingKeys = {
  all: ['viewings'] as const,
  seller: (status: ViewingStatusFilter) => [...viewingKeys.all, 'seller', status] as const,
};
