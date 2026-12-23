import { apiRequest } from '@/src/infrastructure/api';

export interface VillaCollection {
    /** Every luxury villa on the market. */
    count: number;
    minPrice: number | null;
}

interface Answer {
    properties: { price?: number }[];
    pagination: { total: number };
}

/** The cheapest first, but promoted villas come before them, so one row is not enough. */
const ROWS = 50;

export async function fetchVillaCollection(signal?: AbortSignal): Promise<VillaCollection> {
    const { properties, pagination } = await apiRequest<Answer>(
        `/properties?propertyType=luxury-villa&sortBy=price_asc&limit=${ROWS}`, { signal },
    );
    const prices = properties.map(({ price }) => price ?? 0).filter((price) => price > 0);
    return { count: pagination.total, minPrice: prices.length > 0 ? Math.min(...prices) : null };
}
