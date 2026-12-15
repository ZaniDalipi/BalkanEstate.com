import { useEffect, useRef } from 'react';
import { socketService } from '@/src/infrastructure/realtime/socketService';

export interface AgencyRealtimeHandlers {
  /** A member left or was removed (`totalAgents`: the count the server has now, when it sends it). */
  onMemberRemoved: (agentId: string, totalAgents?: number) => void;
  onMemberAdded: () => void;
  onJoinRequest: () => void;
}

/** The agency's live updates: members coming and going, new join requests. */
export const useAgencyRealtime = (agencyId: string, handlers: AgencyRealtimeHandlers): void => {
  const latest = useRef(handlers);
  useEffect(() => { latest.current = handlers; });

  useEffect(() => socketService.onAgencyUpdate(agencyId, data => {
    if (data.type === 'member-removed' && data.agentId) {
      const total = typeof data.totalAgents === 'number' ? data.totalAgents : undefined;
      latest.current.onMemberRemoved(String(data.agentId), total);
    }
    if (data.type === 'member-added') latest.current.onMemberAdded();
    if (data.type === 'join-request-new') latest.current.onJoinRequest();
  }), [agencyId]);
};
