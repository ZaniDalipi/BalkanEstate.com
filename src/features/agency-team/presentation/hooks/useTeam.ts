import { useQuery } from '@tanstack/react-query';
import { agencyTeamKeys } from '@/src/shared/query/queryKeys';
import { getTeam } from '../../data/teamApi';

/** Seats, plans and the shared listings of an agency. For its owner and admins. */
export function useTeam(agencyId: string) {
  const { data: team, isPending, isError, refetch } = useQuery({
    queryKey: agencyTeamKeys.of(agencyId), queryFn: () => getTeam(agencyId), enabled: !!agencyId, staleTime: 10_000, refetchOnMount: 'always', retry: 1,
  });
  return { team, isLoading: isPending, hasFailed: isError && !team, retry: () => { void refetch(); } };
}
