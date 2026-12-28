import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminKeys } from '@/src/shared/query/queryKeys';
import { changeListingAmount, getListingAmount, type ListingChange, type ListingsOf } from '../api/listingAmountApi';

/** How many listings a user or an agency has now, and staff's change to it. */
export function useListingAmount(of: ListingsOf) {
  const queryClient = useQueryClient();
  const queryKey = adminKeys.listingAmount(of.kind, of.id);
  const { data: amount, isPending, isError, refetch } = useQuery({ queryKey, queryFn: () => getListingAmount(of), staleTime: 0, retry: 1 });
  const { mutate, isPending: isSaving, isSuccess, error, reset } = useMutation({
    mutationFn: (change: ListingChange) => changeListingAmount(of, change),
    onSuccess: (changed) => { queryClient.setQueryData(queryKey, changed); },
  });
  return { amount, isLoading: isPending, hasFailed: isError && !amount, retry: () => { void refetch(); }, change: mutate, isSaving, isSaved: isSuccess, saveError: error, reset };
}
