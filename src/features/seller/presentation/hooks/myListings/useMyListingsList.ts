/**
 * The seller's listings, 20 at a time as they scroll. Filters and the search
 * box go to the server (the search after 300 ms); the list reloads on any
 * listing change pushed over the socket and when the seller comes back here.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PropertyStatus } from '@/src/shared/types/models';
import { useMyListingsInfinite, useRealtimeProperties } from '@/src/features/properties';
import { useRouteView } from '@/src/app/router/useRouteView';
import { visibleMyListings, type ListingTypeFilter, type RoleFilter } from '../../../domain/myListings';

const SEARCH_WAIT_MS = 300;

export const useMyListingsList = () => {
    const [status, setStatus] = useState<PropertyStatus | 'all'>('all');
    const [role, setRole] = useState<RoleFilter>('all');
    const [listingType, setListingType] = useState<ListingTypeFilter>('all');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    useEffect(() => {
        const timeout = setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_WAIT_MS);
        return () => clearTimeout(timeout);
    }, [search]);

    const list = useMyListingsInfinite({
        status,
        listingType: listingType === 'all' ? undefined : listingType,
        role: role === 'all' ? undefined : role,
        search: debouncedSearch,
    });
    const { refetch, fetchNextPage } = list;
    const reload = useCallback(() => { refetch(); }, [refetch]);
    const loadMore = useCallback(() => { fetchNextPage(); }, [fetchNextPage]);

    // It only ever shows what the server stores, so any change re-reads it.
    useRealtimeProperties({ onPropertyCreated: reload, onPropertyUpdated: reload, onPropertyDeleted: reload });

    // Coming back to this page (e.g. from editing a listing) reloads it.
    const { view } = useRouteView();
    const previousViewRef = useRef(view);
    useEffect(() => {
        if (previousViewRef.current !== view) reload();
        previousViewRef.current = view;
    }, [view, reload]);

    const visible = useMemo(
        () => visibleMyListings(list.listings, { search, status, role, listingType }),
        [list.listings, status, role, listingType, search],
    );

    return {
        list, visible, reload, loadMore,
        filters: { status, setStatus, role, setRole, listingType, setListingType, search, setSearch },
    };
};
