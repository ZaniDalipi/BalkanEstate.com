import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { myPlanKeys } from '@/src/shared/query/queryKeys';
import { getMyPlan } from '../../data/myPlanApi';

/** Sent when a plan was bought, given, changed or ended on another part of the page. */
const PLAN_CHANGED = 'subscriptionUpdated';

/** What the signed-in person has now: listings left, their agency, and what will be hidden. */
export function useMyPlan(userId: string | undefined) {
  const queryClient = useQueryClient();
  const { data: plan, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: myPlanKeys.mine(userId ?? ''), queryFn: getMyPlan, enabled: !!userId, staleTime: 10_000, refetchOnMount: 'always', retry: 1,
  });

  useEffect(() => {
    const refresh = () => { void queryClient.invalidateQueries({ queryKey: myPlanKeys.all }); };
    window.addEventListener(PLAN_CHANGED, refresh);
    return () => window.removeEventListener(PLAN_CHANGED, refresh);
  }, [queryClient]);

  return { plan, isLoading: isPending && !!userId, hasFailed: isError && !plan, isFetching, retry: () => { void refetch(); } };
}
