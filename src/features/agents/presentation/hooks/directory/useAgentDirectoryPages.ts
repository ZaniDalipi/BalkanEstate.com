import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRefreshing } from '@/src/shared/hooks/useRefreshing';
import { agentKeys } from '../../../data/agentKeys';
import { getAgentPage, getAgentTotals } from '../../../data/agentDirectoryApi';
import { agentRequest, type AgentSearch } from '../../../domain/agentSearch';

const PAGE = 9;
const FRESH_MS = 5 * 60_000;

/** The agents a search finds, a page at a time, and how many there are in all. */
export function useAgentDirectory(search: AgentSearch) {
  const signature = agentRequest(search, 1, PAGE).toString();
  const query = useInfiniteQuery({
    queryKey: agentKeys.directory(signature),
    queryFn: ({ pageParam, signal }) => getAgentPage(agentRequest(search, pageParam, PAGE), signal),
    initialPageParam: 1,
    getNextPageParam: ({ pagination }) => (pagination.page < pagination.pages ? pagination.page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: FRESH_MS,
  });
  const refreshing = useRefreshing(signature);

  return {
    agents: query.data?.pages.flatMap((page) => page.agents) ?? [],
    total: query.data?.pages.at(-1)?.pagination.total ?? 0,
    /** Nothing to show for this search yet. */
    isLoading: query.isLoading || query.isPlaceholderData || refreshing,
    isLoadingMore: query.isFetchingNextPage,
    isError: query.isError,
    hasMore: query.hasNextPage,
    showMore: () => void query.fetchNextPage(),
    retry: () => void query.refetch(),
  };
}

/** The whole directory in figures, for the hero. */
export function useAgentTotals() {
  return useQuery({ queryKey: agentKeys.totals(), queryFn: ({ signal }) => getAgentTotals(signal), staleTime: FRESH_MS }).data;
}
