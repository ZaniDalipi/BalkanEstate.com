import { useQuery } from '@tanstack/react-query';
import { getAgencyAgents, getPublicAgency } from '@/src/features/agencies';
import type { Agent } from '@/src/shared/types/models';
import { searchAgents } from '../../../data/agentApi';
import { agentKeys } from '../../../data/agentKeys';
import { agencyColleagues, DEFAULT_HEADER_GRADIENT, nearbyAgents } from '../../../domain/agentProfile';

/**
 * Who the agent works with: an agency agent's colleagues and the agency (its
 * gradient colours the header); an independent agent's neighbours.
 */
export function useAgentCircle(agent: Agent, isAgencyAgent: string | false) {
  const agencyId = isAgencyAgent && agent.agencyId ? agent.agencyId : '';
  const colleagues = useQuery({
    queryKey: agentKeys.colleagues(agencyId),
    queryFn: () => getAgencyAgents(agencyId),
    enabled: !!agencyId,
    placeholderData: undefined,
  });
  // Optional: without it the header keeps its default colours.
  const agency = useQuery({
    queryKey: agentKeys.agency(agencyId),
    queryFn: () => getPublicAgency(agencyId),
    enabled: !!agencyId,
    retry: false,
    placeholderData: undefined,
  });
  const everyone = useQuery({
    queryKey: agentKeys.everyone(),
    queryFn: () => searchAgents(),
    enabled: !agencyId,
    placeholderData: undefined,
  });

  const similarAgents = agencyId
    ? agencyColleagues(colleagues.data?.agents ?? [], agent)
    : nearbyAgents(everyone.data?.agents ?? [], agent);
  const gradient = agency.data?.coverGradient;
  return {
    similarAgents,
    loadingSimilarAgents: agencyId ? colleagues.isPending : everyone.isPending,
    agencyData: agency.data ?? null,
    agencyGradient: gradient ? `bg-gradient-to-r ${gradient}` : DEFAULT_HEADER_GRADIENT,
  };
}
