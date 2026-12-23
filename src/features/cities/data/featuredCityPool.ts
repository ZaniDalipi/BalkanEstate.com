import { getFeaturedCities } from './cityApi';
import { cityKeys } from './cityKeys';

/**
 * The 50 featured cities under one key, shared by the home page's popular
 * cities (and its prefetch) and the seller's market tips. Callers add their
 * own cache options.
 */
export const featuredCityPoolQuery = {
  queryKey: cityKeys.featuredPool(),
  queryFn: () => getFeaturedCities(50),
};
