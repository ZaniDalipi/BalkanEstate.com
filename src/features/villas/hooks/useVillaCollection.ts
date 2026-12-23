import { useQuery } from '@tanstack/react-query';
import { propertyKeys } from '@/src/features/properties/api';
import { fetchVillaCollection } from '../data/villaCollectionApi';

/** The size of the whole collection for the page's hero, whatever is being searched for. */
export const useVillaCollection = () => useQuery({
    queryKey: propertyKeys.list({ villaCollection: true }),
    queryFn: ({ signal }) => fetchVillaCollection(signal),
    staleTime: 5 * 60 * 1000,
}).data;
