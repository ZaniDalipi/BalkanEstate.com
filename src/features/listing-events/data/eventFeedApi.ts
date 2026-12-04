import { apiRequest } from '@/src/infrastructure/api';
import { thisWeekRange } from '../domain/thisWeekRange';

/**
 * Homes with an open house from now until the end of this Sunday, soonest first,
 * as the API sends them (the hook maps them with the properties feature's transform).
 */
export async function fetchOpenHousesThisWeek(limit: number, country: string | undefined, now: Date): Promise<unknown[]> {
  const { from, to } = thisWeekRange(now);
  const params = new URLSearchParams({
    openHouseFrom: from.toISOString(),
    openHouseTo: to.toISOString(),
    sortBy: 'events-soonest',
    limit: String(limit),
  });
  if (country && country !== 'any') params.set('country', country);
  const res = await apiRequest<{ properties: unknown[] }>(`/properties?${params.toString()}`);
  return res.properties;
}
