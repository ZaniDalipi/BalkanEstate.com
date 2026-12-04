import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAgentJoinRequests } from '../../../data/agencyApi';
import { agencyKeys } from '../../../data/agencyKeys';
import { pendingAgentRequests, type AgentJoinRequest } from '../../../domain/agencyManagement';

type MyRequests = Awaited<ReturnType<typeof getAgentJoinRequests>>;

/**
 * The signed-in agent's pending join requests. Not critical: a failed load
 * shows none. `addPending` shows a just-sent request until the server's list arrives.
 */
export const useMyJoinRequests = () => {
  const queryClient = useQueryClient();
  const key = agencyKeys.myJoinRequests();
  const { data } = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => getAgentJoinRequests(signal),
    select: (result: MyRequests) => pendingAgentRequests(result.joinRequests),
    retry: false,
  });

  return {
    pending: data ?? [],
    refresh: () => queryClient.invalidateQueries({ queryKey: key }),
    addPending: (request: AgentJoinRequest) =>
      queryClient.setQueryData<MyRequests>(key, old => ({ ...old, joinRequests: [...(old?.joinRequests ?? []), request] })),
  };
};
