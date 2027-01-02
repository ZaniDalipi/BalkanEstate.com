import { useQuery } from '@tanstack/react-query';
import { agencyKeys, getAgencyJoinRequests } from '@/src/features/agencies';

/** How many agents are waiting to join (the sidebar's badge). */
/** Only the people who run the agency may read who wants to join (`canManage`). */
export function usePendingJoinRequestCount(agencyId: string, canManage: boolean): number {
  const { data } = useQuery({
    queryKey: agencyKeys.dashboardJoinRequests(agencyId),
    queryFn: () => getAgencyJoinRequests(agencyId),
    staleTime: 60_000,
    enabled: !!agencyId && canManage,
  });
  return (data?.joinRequests || []).filter((r: { status: string }) => r.status === 'pending').length;
}
