import { useQuery } from '@tanstack/react-query';
import type { ArticleFilters, ArticlesResponse } from '../../domain/article';
import { BLOG_PAGE_SIZE } from '../../domain/articleQuery';
import { articlesApi } from '../../data/articlesApi';
import { articleKeys } from '../../data/articleKeys';
import { retryUnlessClientError } from './retryPolicy';

/** A page of published articles for the given filters. */
export const useArticles = (filters: ArticleFilters = {}) => {
  const { category, country, tag, page = 1, limit = BLOG_PAGE_SIZE, search } = filters;
  const normalized = { category, country, tag, page, limit, search };

  const { data, isLoading, error } = useQuery<ArticlesResponse, Error>({
    queryKey: articleKeys.list(normalized),
    queryFn: ({ signal }) => articlesApi.list(normalized, signal),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: retryUnlessClientError(2),
    refetchOnWindowFocus: false,
  });

  return {
    articles: data?.articles ?? [],
    pagination: data?.pagination,
    isLoading,
    error: error ?? null,
  };
};
