import { useQuery } from '@tanstack/react-query';
import { getAgentListingsLimit } from '../../../data/agencyApi';
import { agencyKeys } from '../../../data/agencyKeys';

/** What an agency coupon gives each month: 30 until (or unless) the product says otherwise. */
export function useAgentListingsLimit(): number {
  const { data } = useQuery({
    queryKey: agencyKeys.agentListingsLimit(),
    queryFn: getAgentListingsLimit,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return data ?? 30;
}
