import { useCallback, useEffect, useRef, useState } from 'react';
import type { Property } from '@/types';

export interface LoadedListings {
    properties: Property[];
    total: number | undefined;
}

/**
 * A search page's whole list, loaded once and filtered on the page.
 *
 * - `reload` cancels a request still running, so a late answer never
 *   overwrites a newer one (and nothing is set after the page closes).
 * - `describeError` turns a failure into the text the page shows.
 * - Another part of the app can update the list at once, before the server
 *   confirms: `property-status-update` (marked rented / available) and
 *   `property-deleted` window events.
 */
export function useLoadedListings(
    load: (signal: AbortSignal) => Promise<LoadedListings>,
    describeError: (error: unknown) => string,
) {
    const [properties, setProperties] = useState<Property[]>([]);
    const [total, setTotal] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    // The latest callbacks, so `reload` stays stable (the realtime socket holds it).
    const loadRef = useRef(load);
    const describeRef = useRef(describeError);
    useEffect(() => {
        loadRef.current = load;
        describeRef.current = describeError;
    });

    const reload = useCallback(async () => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setIsLoading(true);
        setError(null);
        try {
            const result = await loadRef.current(controller.signal);
            if (controller.signal.aborted) return;
            setProperties(result.properties);
            setTotal(result.total ?? result.properties.length);
        } catch (err: unknown) {
            if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) return;
            setError(describeRef.current(err));
        } finally {
            if (!controller.signal.aborted) setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void reload();
        return () => abortRef.current?.abort();
    }, [reload]);

    useEffect(() => {
        const onStatus = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (!detail?.id || !detail?.status) return;
            setProperties(prev => prev.map(p =>
                p.id === detail.id ? { ...p, status: detail.status, rentedAt: detail.rentedAt, rentedUntil: detail.rentedUntil } : p,
            ));
        };
        const onDeleted = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.id) setProperties(prev => prev.filter(p => p.id !== detail.id));
        };
        window.addEventListener('property-status-update', onStatus);
        window.addEventListener('property-deleted', onDeleted);
        return () => {
            window.removeEventListener('property-status-update', onStatus);
            window.removeEventListener('property-deleted', onDeleted);
        };
    }, []);

    return { properties, total, isLoading, error, reload };
}
