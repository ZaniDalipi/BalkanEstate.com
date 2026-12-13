import type { QueryClient } from '@tanstack/react-query';
import { developmentKeys } from '../../data/developmentKeys';

/**
 * A listing changed (saved, sold, rented, made private, deleted…): every
 * residence view this browser holds may show it on a unit — its photos,
 * figures, price, status — so drop them all. Open pages refetch at once,
 * the rest on their next visit. The server works the units out from the
 * listings on every request, so the fresh copy is the listing as it is now.
 */
export const refreshResidenceViews = (queryClient: QueryClient): Promise<void> =>
  queryClient.invalidateQueries({ queryKey: developmentKeys.all });
