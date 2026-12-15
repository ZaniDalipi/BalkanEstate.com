import { useQuery } from '@tanstack/react-query';
import { agencyKeys, getAgencies } from '@/src/features/agencies';
import { getAgent, searchAgents } from '../../../data/agentApi';
import { agentKeys } from '../../../data/agentKeys';
import { findListedAgent } from '../../../domain/agentDirectory';

const AGENT_LIMIT = 100;
const AGENCY_LIMIT = 12;

/**
 * The directory's data: the first 100 agents, 12 agencies, and the agent a link
 * names, loaded by itself only when the list does not have them.
 */
export function useAgentDirectory(selectedAgentId: string | null) {
  const agents = useQuery({
    queryKey: agentKeys.directory(''),
    queryFn: () => searchAgents({ limit: AGENT_LIMIT }),
    placeholderData: undefined,
  });
  const agencies = useQuery({
    queryKey: agencyKeys.list({ limit: AGENCY_LIMIT }),
    queryFn: () => getAgencies({ limit: AGENCY_LIMIT }),
    placeholderData: undefined,
  });
  const list = agents.data?.agents ?? [];
  const listed = selectedAgentId ? findListedAgent(list, selectedAgentId) : undefined;
  const linked = useQuery({
    queryKey: agentKeys.detail(selectedAgentId ?? ''),
    queryFn: () => getAgent(selectedAgentId ?? ''),
    enabled: !!selectedAgentId && !agents.isPending && !listed,
    retry: false,
    placeholderData: undefined,
  });

  return {
    agents: list,
    agencies: agencies.data?.agencies ?? [],
    loading: agents.isPending,
    selectedAgent: selectedAgentId ? (listed ?? linked.data ?? null) : null,
    fetchingAgent: !!selectedAgentId && !listed && linked.isFetching,
  };
}
