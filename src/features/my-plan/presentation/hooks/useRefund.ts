import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { myPlanKeys } from '@/src/shared/query/queryKeys';
import { getRefundOffer, requestRefund } from '../../data/myPlanApi';

/** What the refund policy gives back now, and asking for it. */
export function useRefund(userId: string) {
  const queryClient = useQueryClient();
  const queryKey = myPlanKeys.refund(userId);
  const { data: offer, isError, refetch } = useQuery({ queryKey, queryFn: getRefundOffer, staleTime: 0, retry: 1 });
  const { mutate, isPending, isError: couldNotAsk } = useMutation({
    mutationFn: requestRefund,
    onSuccess: (asked) => { queryClient.setQueryData(queryKey, asked); },
    onError: () => { void queryClient.invalidateQueries({ queryKey }); },
  });
  return { offer, hasFailed: isError && !offer, retry: () => void refetch(), ask: mutate, isAsking: isPending, couldNotAsk };
}
