import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { getAgentByUser } from '../../data/accountApi';
import { accountKeys } from '../../data/accountKeys';
import type { AccountUser } from '../../domain/accountUser';

/**
 * An agent's own record (their professional fields), asked for again each time
 * the signed-in user changes, as the profile did. Unreadable reads as none.
 */
export function useAgentRecord(user: Pick<AccountUser, 'id' | 'role'>) {
  const enabled = user.role === 'agent' && !!user.id && !!tokenService.getAccessToken();
  const query = useQuery({
    queryKey: accountKeys.agentRecord(user.id),
    queryFn: async () => {
      try { return await getAgentByUser(user.id); } catch { return null; }
    },
    enabled,
    staleTime: Infinity,
    retry: false,
  });
  const { refetch } = query;

  // A new user object (a save, a role switch) asks again; the first ask is the query's own.
  const askedFor = useRef(user);
  useEffect(() => {
    if (user === askedFor.current) return;
    askedFor.current = user;
    if (enabled) void refetch();
  }, [user, enabled, refetch]);

  return query;
}
