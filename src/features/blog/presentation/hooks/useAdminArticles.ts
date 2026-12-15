import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminArticlesApi, ADMIN_PAGE_SIZE, type AdminStatusFilter } from '../../data/adminArticlesApi';
import { articleKeys } from '../../data/articleKeys';

/**
 * The admin article list and its actions. After a publish toggle or a delete
 * the admin lists reload, and the public blog lists are marked stale so
 * readers see the change.
 */
export const useAdminArticles = (page: number, status: AdminStatusFilter) => {
  const queryClient = useQueryClient();

  const list = useQuery({
    queryKey: articleKeys.adminList(page, status),
    queryFn: ({ signal }) => adminArticlesApi.list(page, status, signal),
    // An admin screen: always show what is on the server now, and show the
    // loading rows on every reload (as before), not the previous page.
    staleTime: 0,
    placeholderData: undefined,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const refreshAll = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: articleKeys.adminAll() }),
    queryClient.invalidateQueries({ queryKey: ['articles'] }),
    queryClient.invalidateQueries({ queryKey: ['article'] }),
  ]);

  const togglePublish = useMutation({
    mutationFn: (id: string) => adminArticlesApi.togglePublish(id),
    onSuccess: refreshAll,
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminArticlesApi.remove(id),
    onSuccess: refreshAll,
  });

  const total = list.data?.pagination?.total ?? 0;

  return {
    articles: list.data?.articles ?? [],
    total,
    totalPages: Math.ceil(total / ADMIN_PAGE_SIZE),
    /** True while any (re)load runs: the table shows its placeholder rows. */
    isLoading: list.isFetching,
    loadError: list.error as Error | null,
    reload: () => list.refetch(),
    refreshAll,
    togglePublish,
    remove,
  };
};
