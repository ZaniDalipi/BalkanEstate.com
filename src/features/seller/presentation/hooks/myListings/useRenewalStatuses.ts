/** Each listing's renewal countdown, recalculated when the list changes and every minute. */
import { useEffect, useState } from 'react';
import type { Property } from '@/src/shared/types/models';
import { renewalStatusOf, type RenewalStatus } from '../../../domain/listingActions';

export const useRenewalStatuses = (listings: Property[]) => {
    const [statuses, setStatuses] = useState<Record<string, RenewalStatus>>({});
    useEffect(() => {
        const recalculate = () => {
            const now = Date.now();
            const next: Record<string, RenewalStatus> = {};
            listings.forEach(p => { next[p.id] = renewalStatusOf(p.lastRenewed, now); });
            setStatuses(next);
        };
        recalculate();
        const interval = setInterval(recalculate, 60000);
        return () => clearInterval(interval);
    }, [listings]);
    return statuses;
};
