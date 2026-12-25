import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Property } from '@/src/shared/types/models';
import { getViewingAvailability } from '../../../data/viewingApi';
import { rentalKeys } from '../../../data/rentalKeys';
import { localAvailability, type AvailabilityData } from '../../../domain/viewingSchedule';

type Update = AvailabilityData | null | ((prev: AvailabilityData | null) => AvailabilityData | null);

/**
 * The listing's viewing hours and booked slots (a query), asked for each
 * time the modal opens; when the server cannot answer, the listing's own
 * visit hours (with no booked slots known). `setAvailability` changes the
 * shown answer, e.g. to grey out a slot just booked.
 */
export function useViewingAvailability(property: Property, isOpen: boolean) {
    const queryClient = useQueryClient();
    const key = rentalKeys.viewingAvailability(property.id);
    const visitAvailability = property.visitAvailability;
    const query = useQuery({
        queryKey: key,
        queryFn: ({ signal }) => getViewingAvailability(property.id, signal).catch((err: unknown) => {
            // A cancelled ask stays cancelled; any other failure falls back to the listing.
            if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) throw err;
            return localAvailability(visitAvailability);
        }),
        enabled: isOpen,
        staleTime: 0,
        retry: false,
    });

    const setAvailability = (update: Update) =>
        queryClient.setQueryData<AvailabilityData | null>(key, (prev) =>
            typeof update === 'function' ? update(prev ?? null) : update);

    return {
        availability: query.data ?? null,
        setAvailability,
        // As before: loading until the first answer, and again while each opening asks.
        loadingAvailability: query.data === undefined || query.isFetching,
    };
}
