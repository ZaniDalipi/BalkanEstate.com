import { useEffect, useState } from 'react';
import type { Property } from '@/src/shared/types/models';
import { getViewingAvailability } from '../../../data/viewingApi';
import { localAvailability, type AvailabilityData } from '../../../domain/viewingSchedule';

/**
 * The listing's viewing hours and booked slots, asked for each time the
 * modal opens; when the server cannot answer, the listing's own visit hours
 * (with no booked slots known).
 */
export function useViewingAvailability(property: Property, isOpen: boolean) {
    const [availability, setAvailability] = useState<AvailabilityData | null>(null);
    const [loadingAvailability, setLoadingAvailability] = useState(true);
    const visitAvailability = property.visitAvailability;

    useEffect(() => {
        if (!isOpen) return;
        setLoadingAvailability(true);
        const controller = new AbortController();
        getViewingAvailability(property.id, controller.signal)
            .then(data => {
                setAvailability(data);
                setLoadingAvailability(false);
            })
            .catch((err: unknown) => {
                if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) return;
                setAvailability(localAvailability(visitAvailability));
                setLoadingAvailability(false);
            });
        return () => controller.abort();
    }, [isOpen, property.id, visitAvailability]);

    return { availability, setAvailability, loadingAvailability };
}
