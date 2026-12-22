import { useQuery } from '@tanstack/react-query';
import { agentKeys } from '../api/agentKeys';
import { getAgentDetails } from '../api/agentApi';
import { Agent } from '@/types';

/** The server has no such agent (the HTTP client puts the status on its errors). */
const isMissing = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 404;

interface UseAgentOptions {
  enabled?: boolean;
}

export function useAgent(agentId: string | null | undefined, options: UseAgentOptions = {}) {
  const { enabled = true } = options;

  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: agentKeys.detail(agentId || ''),
    queryFn: async () => {
      if (!agentId) throw new Error('Agent ID is required');
      return await getAgentDetails(agentId);
    },
    enabled: !!agentId && enabled,
    // Distinct-entity detail view — opt out of the global keepPreviousData
    // default so switching agents shows a loading state, not the prior agent.
    placeholderData: undefined,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: (failureCount, error) => !isMissing(error) && failureCount < 3,
  });

  return {
    agent: (data?.agent ?? null) as Agent | null,
    properties: data?.properties || { forSale: [], forRent: [], sold: [] },
    stats: data?.stats || null,
    isLoading,
    error,
    refetch,
    isNotFound: isMissing(error),
  };
}
