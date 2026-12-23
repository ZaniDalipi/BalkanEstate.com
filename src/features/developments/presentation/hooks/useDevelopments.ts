import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { developmentKeys } from '../../data/developmentKeys';
import {
  listMyDevelopments,
  listPublicDevelopments,
  type PublicListFilters,
} from '../../data/developmentsApi';

/** Developments the signed-in user owns or belongs to (dashboard list). */
export function useMyDevelopments(filters: { status?: string; limit?: number; skip?: number } = {}) {
  const query = useQuery({
    queryKey: developmentKeys.mineList(filters),
    queryFn: () => listMyDevelopments(filters),
    staleTime: 60_000,
  });
  return {
    developments: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

/** Published developments for public discovery. */
export function usePublicDevelopments(filters: PublicListFilters = {}) {
  const query = useQuery({
    queryKey: developmentKeys.publicList(filters),
    queryFn: ({ signal }) => listPublicDevelopments(filters, signal),
    staleTime: 5 * 60_000,
  });
  return {
    developments: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    error: query.error,
  };
}

/** Every published development, a page at a time. */
export function useAllPublicDevelopments(pageSize: number) {
  const query = useInfiniteQuery({
    queryKey: developmentKeys.publicPages(pageSize),
    queryFn: ({ pageParam, signal }) => listPublicDevelopments({ limit: pageSize, skip: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0);
      return last.items.length > 0 && loaded < last.total ? loaded : undefined;
    },
    staleTime: 5 * 60_000,
  });
  const developments = query.data?.pages.flatMap((page) => page.items) ?? [];
  return {
    developments,
    left: query.hasNextPage ? (query.data?.pages.at(-1)?.total ?? 0) - developments.length : 0,
    isLoading: query.isLoading,
    isLoadingMore: query.isFetchingNextPage,
    error: query.error,
    showMore: query.fetchNextPage,
  };
}
