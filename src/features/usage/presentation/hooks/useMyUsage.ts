import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usageKeys } from '@/src/shared/query/queryKeys';
import { askForMore, getMyUsage } from '../../data/usageApi';
import type { LimitName, UsageLine } from '../../domain/usage';

/** What the signed-in person used of every limit. Read again each time a page shows it. */
export const useMyUsage = (enabled = true) => useQuery({ queryKey: usageKeys.mine(), queryFn: getMyUsage, enabled, staleTime: 0 });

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
