import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { errorStatus } from '@/src/shared/api';
import { usageKeys } from '@/src/shared/query/queryKeys';
import { askForMore, getMyUsage } from '../../data/usageApi';
import type { LimitName, UsageLine } from '../../domain/usage';

/** While it cannot be loaded, such as when the server starts again, it is tried again by itself. */
const TRY_AGAIN_MS = 10_000;
/** After too many requests, sooner would only use up more of them. */
const AFTER_TOO_MANY_MS = 60_000;
const waitFor = (error: unknown): number => (errorStatus(error) === 429 ? AFTER_TOO_MANY_MS : TRY_AGAIN_MS);

/** What the signed-in person used of every limit. Read again each time a page shows it. */
export const useMyUsage = (enabled = true) => useQuery({
  queryKey: usageKeys.mine(), queryFn: getMyUsage, enabled, staleTime: 0,
  refetchInterval: ({ state }) => (state.status === 'error' ? waitFor(state.error) : false),
});

export function useUsageLine(name: LimitName) {
  const { data, isPending, isError } = useMyUsage();
  return { line: data?.find((one) => one.name === name), isPending, isError };
}

/** Sends a request to the team; the line then says since when it waits. */
export function useAskForMore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: askForMore,
    onSuccess: ({ name, askedAt }) => {
      queryClient.setQueryData<UsageLine[]>(usageKeys.mine(), (lines) => lines?.map((line) => (line.name === name ? { ...line, askedAt } : line)));
    },
  });
}
