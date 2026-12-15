import { useQuery } from '@tanstack/react-query';
import { articlesApi } from '../../data/articlesApi';
import { articleKeys } from '../../data/articleKeys';

const FACET_STALE_MS = 10 * 60 * 1000;

/** Categories and countries with article counts, for the blog filters. */
export const useArticleFacets = () => {
  const categories = useQuery({
    queryKey: articleKeys.categories(),
    queryFn: ({ signal }) => articlesApi.categories(signal),
    staleTime: FACET_STALE_MS,
  });
  const countries = useQuery({
    queryKey: articleKeys.countries(),
    queryFn: ({ signal }) => articlesApi.countries(signal),
    staleTime: FACET_STALE_MS,
  });
  return {
    categories: categories.data?.categories ?? [],
    countries: countries.data?.countries ?? [],
  };
};

/** The 20 most used tags (empty when the request fails). */
export const usePopularTags = (): string[] => {
  const { data } = useQuery({
    queryKey: articleKeys.popularTags(),
    queryFn: ({ signal }) => articlesApi.popularTags(signal),
    staleTime: FACET_STALE_MS,
  });
  return data?.tags?.slice(0, 20) ?? [];
};
