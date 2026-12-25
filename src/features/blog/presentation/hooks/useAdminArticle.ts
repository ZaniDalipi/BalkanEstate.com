import { useQuery } from '@tanstack/react-query';
import { adminArticlesApi } from '../../data/adminArticlesApi';
import { articleKeys } from '../../data/articleKeys';

/**
 * One article for the admin form, loaded each time the form opens (as
 * before): nothing is kept after the form closes, so a reopened article is
 * never shown from an older copy, and a failure shows at once.
 */
export const useAdminArticle = (id: string | null) =>
  useQuery({
    queryKey: articleKeys.adminDetail(id ?? ''),
    queryFn: () => adminArticlesApi.get(id as string),
    enabled: id !== null,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
