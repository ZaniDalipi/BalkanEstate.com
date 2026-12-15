import { useQuery } from '@tanstack/react-query';
import type { ArticleDetail } from '../../domain/article';
import { articlesApi } from '../../data/articlesApi';
import { articleKeys } from '../../data/articleKeys';
import { retryUnlessClientError } from './retryPolicy';

/** One published article by slug; a 404 is not retried. */
export const useArticle = (slug: string | null) => {
  const { data, isLoading, error } = useQuery<{ article: ArticleDetail }, Error>({
    queryKey: articleKeys.detail(slug),
    queryFn: ({ signal }) => articlesApi.get(slug as string, signal),
    enabled: !!slug,
    // Distinct-entity detail view — opt out of the global keepPreviousData
    // default so switching articles shows a loading state, not the prior one.
    placeholderData: undefined,
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: retryUnlessClientError(1),
    refetchOnWindowFocus: false,
  });

  return {
    article: data?.article ?? null,
    isLoading,
    error: error ?? null,
  };
};
