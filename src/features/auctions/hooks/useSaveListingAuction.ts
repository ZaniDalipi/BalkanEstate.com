import { useMutation, useQueryClient } from '@tanstack/react-query';
import { listingEventKeys } from '@/src/shared/query/queryKeys';
import type { ListingAuction } from '@/src/shared/types/property.types';
import { saveListingAuction } from '../api/auctionApi';

/** Seller, from My Listings: set or remove a listing's auction. */
export function useSaveListingAuction(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (auction: ListingAuction | null) => saveListingAuction(propertyId, auction),
    onSuccess: () => Promise.all([
      // Every property list and detail (My Listings, search, the listing page).
      qc.invalidateQueries({ queryKey: ['properties'] }),
      qc.invalidateQueries({ queryKey: listingEventKeys.all }),
    ]),
  });
}
