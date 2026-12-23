import { useQuery } from '@tanstack/react-query';
import { getAgent } from '../../data/agentApi';
import { agentKeys } from '../../data/agentKeys';

/** The server has no such agent (the HTTP client puts the status on its errors). */
const isMissing = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 404;

/** The agent a link names, loaded by id (no retry once the server says there is none). */
export function useAgent(agentId: string | null | undefined) {
  const { data, isLoading, error } = useQuery({
    queryKey: agentKeys.detail(agentId || ''),
    queryFn: () => getAgent(agentId || ''),
    enabled: !!agentId,
    // Distinct-entity detail view: switching agents shows a loading state, not the prior agent.
    placeholderData: undefined,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: (failureCount, err) => !isMissing(err) && failureCount < 3,
  });
  return { agent: data ?? null, isLoading, isNotFound: isMissing(error) };
}
