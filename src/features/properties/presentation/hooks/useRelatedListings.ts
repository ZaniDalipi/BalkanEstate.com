import { useQuery } from '@tanstack/react-query';
import { initialFilters, type Property } from '@/src/shared/types';
import { getProperties } from '../../data/propertyApi';
import { propertyKeys } from '../../data/propertyKeys';

/** What makes listings related: the same seller, the same agency, or the same kind of home nearby. */
export type RelatedScope =
  | { sellerId: string }
  | { agencyId: string }
  | { city: string; country: string; propertyType: string; listingType: 'sale' | 'rent' };

/** A few of the newest are enough to choose from. */
const LIMIT = 24;

const ask = (extra: Record<string, string>, signal: AbortSignal) =>
  getProperties({ ...initialFilters, listingType: 'any' }, { limit: LIMIT, signal, extra: { ...extra, count: 'false' } });

async function fetchRelated(scope: RelatedScope, signal: AbortSignal): Promise<Property[]> {
  if (!('city' in scope)) return ask({ ...scope }, signal);
  const { city, country, propertyType, listingType } = scope;
  const inCity = await ask({ city, country, listingType }, signal);
  // A small town with little for sale: the same type elsewhere in the country.
  if (inCity.length > 4) return inCity;
  const inCountry = await ask({ country, propertyType, listingType }, signal);
  return [...inCity, ...inCountry.filter((p) => !inCity.some((near) => near.id === p.id))];
}

/** Active listings related to one being viewed; pass null while there is nothing to ask. */
export function useRelatedListings(scope: RelatedScope | null) {
  const { data = [], isLoading } = useQuery({
    queryKey: propertyKeys.list({ related: scope }),
    queryFn: ({ signal }) => fetchRelated(scope!, signal),
    enabled: scope !== null,
    staleTime: 5 * 60 * 1000,
  });
  return { listings: data, isLoading };
}
