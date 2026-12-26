/** "Agents near here": the place an agent search is about, held by the link like the rest of it. */

import type { AgentSearch, AgentSearchChange } from './agentSearch';

export interface MapPoint {
  lat: number;
  lng: number;
}

/** About a kilometre: close enough to rank agents, too coarse to tell whose home it is. */
const DECIMALS = 2;

export const writePoint = ({ lat, lng }: MapPoint): string => `${lat.toFixed(DECIMALS)},${lng.toFixed(DECIMALS)}`;

/** Null for anything that is not a point on the map. */
export function readPoint(text: string): MapPoint | null {
  const parts = text.split(',');
  if (parts.length !== 2 || parts.some((part) => part.trim() === '')) return null;
  const [lat, lng] = parts.map(Number);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

export const hasPlace = (search: AgentSearch): boolean => search.near !== null || search.city.trim() !== '';

/** The place as people say it, neighbourhood first; empty when only a map point is known. */
export const placeName = (search: Pick<AgentSearch, 'area' | 'city'>): string =>
  [search.area.trim(), search.city.trim()].filter(Boolean).join(', ');

/** Back to agents everywhere; an order by distance goes with the place. */
export const withoutPlace = (search: AgentSearch): AgentSearchChange => ({
  near: null, city: null, area: null, country: null, inCountry: null, inCity: null, ...(search.sort === 'nearest' ? { sort: null } : {}),
});

/** The query of a link to the agents closest to a home. */
export function agentsNearQuery(home: { lat?: number; lng?: number; city?: string; area?: string; country?: string }): Record<string, string | undefined> {
  const near = home.lat !== undefined && home.lng !== undefined ? writePoint({ lat: home.lat, lng: home.lng }) : undefined;
  if (!near && !home.city) return {};
  return { near, city: home.city, area: home.area, country: home.country, sort: 'nearest' };
}
