import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { listingFeedKeys } from '../../data/listingSourcesKeys';
import { type TermsStatus, getTermsStatus } from '../../data/listingSourceApi';

/** When the check fails the owner sees the terms again and can accept them. */
const NOT_ACCEPTED: TermsStatus = { accepted: false, version: '1.0', acceptedAt: null };

/** Whether the owner accepted the listing-feeds alpha terms, and a way to record that they just did. */
export function useListingTermsStatus() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: listingFeedKeys.terms(),
    queryFn: () => getTermsStatus().catch(() => NOT_ACCEPTED),
    retry: false,
    staleTime: 5 * 60_000,
  });

  const markAccepted = useCallback(
    (status: TermsStatus) => queryClient.setQueryData(listingFeedKeys.terms(), status),
    [queryClient]
  );

  return { status: query.data, loading: query.isPending, markAccepted };
}
