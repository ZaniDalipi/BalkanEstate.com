import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { agencyKeys } from '@/src/features/agencies';
import { socketService } from '@/src/infrastructure/realtime/socketService';
import { agencyDashboardKeys } from '../../data/agencyDashboardKeys';

/** Refreshes what an agency event changes: members (agents, coupons, overview) or join requests. */
export function useAgencyLiveUpdates(agencyId: string): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!agencyId) return;
    const unsubscribe = socketService.onAgencyUpdate(agencyId, (data) => {
      if (data.type === 'member-removed' || data.type === 'member-joined') {
        queryClient.invalidateQueries({ queryKey: agencyDashboardKeys.agents(agencyId) });
        queryClient.invalidateQueries({ queryKey: agencyDashboardKeys.financial(agencyId) });
        queryClient.invalidateQueries({ queryKey: agencyDashboardKeys.overview(agencyId) });
      }
      if (data.type === 'join-request-new') {
        queryClient.invalidateQueries({ queryKey: agencyKeys.dashboardJoinRequests(agencyId) });
      }
    });
    return unsubscribe;
  }, [agencyId, queryClient]);
}
