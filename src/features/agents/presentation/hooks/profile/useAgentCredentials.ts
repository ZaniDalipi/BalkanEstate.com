import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAgentPublicCredentials, getCredentials, type Credential } from '@/src/features/credentials';
import { agentKeys } from '../../../data/agentKeys';

/** The agent's credentials: all of them for the agent themself, the public ones for anyone else. */
export function useAgentCredentials(userId: string, isOwner: boolean) {
  const queryClient = useQueryClient();
  const key = agentKeys.credentials(userId, isOwner);
  const credentials = useQuery({
    queryKey: key,
    queryFn: () => (isOwner ? getCredentials() : getAgentPublicCredentials(userId)),
    enabled: isOwner || !!userId,
    placeholderData: undefined,
  });
  const setAgentCredentials = (next: Credential[]) => queryClient.setQueryData(key, next);
  return { agentCredentials: credentials.data ?? [], setAgentCredentials };
}
