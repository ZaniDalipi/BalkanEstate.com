import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSellerViewings, updateViewingStatus } from '../../data/viewingApi';
import { viewingKeys } from '../../data/viewingKeys';
import {
  applyViewingAnswer, NO_VIEWING_COUNTS, type SellerViewings, type ViewingAnswer, type ViewingStatusFilter,
} from '../../domain/viewingRequest';

const reason = (err: unknown, fallback: string) => (err instanceof Error && err.message) || fallback;

/**
 * The seller's viewing requests for one status filter, and answering them.
 * Asked for afresh each time the tab opens or the filter changes; an answer
 * updates the list and counts in place instead of asking again.
 */
export function useSellerViewings() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<ViewingStatusFilter>('all');
  const [actionError, setActionError] = useState<string | null>(null);
  const key = viewingKeys.seller(statusFilter);

  const list = useQuery({
    queryKey: key,
    queryFn: () => getSellerViewings(statusFilter),
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const answer = useMutation({
    mutationFn: (v: { id: string; status: ViewingAnswer; cancelReason?: string }) =>
      updateViewingStatus(v.id, v.status, v.cancelReason),
    onSuccess: (_done, v) => {
      queryClient.setQueryData<SellerViewings>(key, prev => (prev ? applyViewingAnswer(prev, v.id, v.status, v.cancelReason) : prev));
    },
    onError: err => setActionError(reason(err, 'Failed to update')),
  });

  const listError = list.error ? reason(list.error, 'Something went wrong') : null;

  return {
    statusFilter,
    /** Another filter asks again, and drops the last action's error, as a fresh load does. */
    setStatusFilter: (next: ViewingStatusFilter) => { setActionError(null); setStatusFilter(next); },
    viewings: list.data?.viewings ?? [],
    counts: list.data?.counts ?? NO_VIEWING_COUNTS,
    isLoading: list.isFetching,
    error: actionError ?? listError,
    retry: () => { setActionError(null); void list.refetch(); },
    /** Resolves true once saved; on failure the reason shows as the tab's error. */
    answer: (id: string, status: ViewingAnswer, cancelReason?: string) => {
      setActionError(null);
      return answer.mutateAsync({ id, status, cancelReason }).then(() => true, () => false);
    },
    answeringId: answer.isPending ? answer.variables?.id ?? null : null,
  };
}

export type SellerViewingsState = ReturnType<typeof useSellerViewings>;
