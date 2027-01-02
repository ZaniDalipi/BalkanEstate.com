import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usageKeys } from '@/src/shared/query/queryKeys';
import { answerLimitRequest, listLimitRequests, type Answer } from '../../data/usageApi';
import type { RequestStatus } from '../../domain/limitRequest';

export const useLimitRequests = (status: RequestStatus, page: number) =>
  useQuery({ queryKey: usageKeys.requests(status, page), queryFn: () => listLimitRequests(status, page), placeholderData: keepPreviousData });

/** Adds more or declines; the lists refresh after each, also when somebody else was faster. */
export function useAnswerRequest(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answer: Answer) => answerLimitRequest(id, answer),
    onSettled: () => queryClient.invalidateQueries({ queryKey: usageKeys.all }),
  });
}
