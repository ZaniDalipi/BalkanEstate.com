import { useQuery } from '@tanstack/react-query';
import { productKeys } from '@/src/shared/query/queryKeys';
import { getPlanNumbers } from '../data/planNumbersApi';

/** What each plan allows now, from the database. Never a number typed into the page. */
export function usePlanNumbers(enabled = true) {
  const { data: numbers, isLoading } = useQuery({
    queryKey: productKeys.numbers(), queryFn: getPlanNumbers, enabled, staleTime: 30_000, refetchOnWindowFocus: true, retry: 2,
  });
  return { numbers, isLoading };
}
