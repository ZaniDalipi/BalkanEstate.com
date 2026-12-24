import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Agent } from '@/src/shared/types/models';
import { getAgent } from '../../../data/agentApi';
import { agentKeys } from '../../../data/agentKeys';

/**
 * The agent as handed to the page, refreshed from the server once shown (the
 * handed-over data stays if that fails), plus what the owner just saved.
 */
export function useFreshAgent(agent: Agent) {
  const agentIdentifier = agent.agentId || agent.id;
  const fresh = useQuery({
    queryKey: agentKeys.detail(agentIdentifier),
    queryFn: () => getAgent(agentIdentifier),
    enabled: !!agentIdentifier,
    retry: false,
    placeholderData: undefined,
  });
  const [saved, setSaved] = useState<Partial<Agent>>({});
  const agentData: Agent = { ...agent, ...fresh.data, ...saved };
  return { agentData, setSavedAgentData: setSaved, refreshAgent: fresh.refetch };
}
