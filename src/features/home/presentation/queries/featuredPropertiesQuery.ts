import type { Property } from '@/src/shared/types';
import { getProperties } from '@/src/features/properties';
import { pickFeaturedProperties } from '../../domain/featuredPicks';
import { homeKeys } from '../../data/homeKeys';

const MINUTE = 60 * 1000;

/** The 20 newest listings, of which the best-featured six are shown. */
export const featuredPropertiesQuery = {
  queryKey: homeKeys.featuredProperties(),
  queryFn: async (): Promise<Property[]> =>
    pickFeaturedProperties(await getProperties({ sortBy: 'newest' } as Parameters<typeof getProperties>[0], { limit: 20 })),
  staleTime: 5 * MINUTE,
  gcTime: 30 * MINUTE,
  retry: 2,
};
