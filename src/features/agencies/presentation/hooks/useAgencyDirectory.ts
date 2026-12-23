import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useRefreshing } from '@/src/shared/hooks/useRefreshing';
import { getAgencyPage, getOwnAgencyPage } from '../../data/agencyDirectoryApi';
import { agencyKeys } from '../../data/agencyKeys';
import { agencyRequest, type AgencySearch } from '../../domain/agencySearch';

/** The top three and six rows of the rest. */
const PAGE = 21;

/** The agencies a search finds, a page at a time; `ownAgencyId` answers "my agency". */
export function useAgencyDirectory(search: AgencySearch, ownAgencyId: string | undefined) {
  const own = search.show === 'mine' ? ownAgencyId : undefined;
  const signature = own ? `own:${own}` : agencyRequest(search, 1, PAGE).toString();
  const query = useInfiniteQuery({
    queryKey: agencyKeys.directory(signature),
    queryFn: ({ pageParam, signal }) => (own ? getOwnAgencyPage(own) : getAgencyPage(agencyRequest(search, pageParam, PAGE), signal)),
    initialPageParam: 1,
    getNextPageParam: ({ pagination }) => (pagination.page < pagination.pages ? pagination.page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 3 * 60_000,
  });
  const refreshing = useRefreshing(signature);
  const last = query.data?.pages.at(-1);
  // The previous search's figures stay up in the hero until the new ones are in.
  const isLoading = query.isLoading || query.isPlaceholderData || refreshing;

  return {
    agencies: query.data?.pages.flatMap((page) => page.agencies) ?? [],
    total: last?.pagination.total,
    summary: last?.summary,
    isLoading,
    isLoadingMore: query.isFetchingNextPage,
    isError: query.isError,
    hasMore: query.hasNextPage,
    showMore: () => void query.fetchNextPage(),
    retry: () => void query.refetch(),
  };
}
