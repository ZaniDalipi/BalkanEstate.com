import { getProperties, propertyKeys } from '@/src/features/properties';
import type { Filters, Property } from '@/src/shared/types/models';
import { extraSearchParams, type SearchArea } from '../../domain/databaseSearch';

export interface ListingsRequest {
    /** From `serverSearchFilters`, so equal questions have equal keys. */
    filters: Filters;
    limit: number;
    area?: SearchArea | null;
    /** From `databaseText`. */
    text?: string | null;
}

/** Under `propertyKeys.lists()`, so a listing change anywhere refreshes them. */
export const searchListingsKey = ({ filters, limit, area = null, text = null }: ListingsRequest) =>
    propertyKeys.list({ search: filters, area, text, limit });

export function fetchSearchListings({ filters, limit, area, text }: ListingsRequest, signal?: AbortSignal): Promise<Property[]> {
    const edges = Object.fromEntries(Object.entries(area ?? {}).map(([edge, value]) => [edge, String(value)]));
    return getProperties({ ...filters, query: text ?? '' }, {
        limit,
        signal,
        extra: { ...extraSearchParams(filters), ...edges, count: 'false' },
    });
}
