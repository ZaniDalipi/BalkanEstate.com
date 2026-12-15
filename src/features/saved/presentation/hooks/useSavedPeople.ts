import { useQuery } from '@tanstack/react-query';
import { getSavedAgents } from '@/src/features/agents';
import { getAgencyFavorites } from '../../data/savedApi';
import { savedKeys } from '../../data/savedKeys';

// Loaded each time the saved page opens, as before (not kept like homes and searches).
const FRESH = { staleTime: 0, gcTime: 5 * 60 * 1000, retry: false } as const;

/** The agents and agencies the signed-in user saved; empty while signed out or on error. */
export function useSavedPeople(isAuthenticated: boolean) {
  const agents = useQuery({ queryKey: savedKeys.agents(), queryFn: getSavedAgents, enabled: isAuthenticated, ...FRESH });
  const agencies = useQuery({ queryKey: savedKeys.agencies(), queryFn: getAgencyFavorites, enabled: isAuthenticated, ...FRESH });
  return {
    agents: agents.data ?? [],
    agencies: agencies.data ?? [],
    isLoadingAgents: agents.isLoading,
    isLoadingAgencies: agencies.isLoading,
  };
}
