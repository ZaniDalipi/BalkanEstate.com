/** What the agent directory can be asked. The link holds it; the database answers it. */

import { hasPlace, writePoint, type MapPoint } from './agentPlace';

export const AGENT_SEARCH_FIELDS = ['all', 'name', 'location', 'specialization'] as const;
export const AGENT_SORTS = ['rating', 'experience', 'sales', 'licensed', 'name', 'nearest'] as const;
export const AGENT_RATINGS = [3, 4, 4.5] as const;
export const AGENT_EXPERIENCE = [1, 3, 5, 10] as const;
export const AGENT_PRICES = ['affordable', 'mid', 'luxury'] as const;

/** `value` is what profiles hold, `label` its translation key. */
export const AGENT_SPECIALIZATIONS = [
  { value: 'Luxury', label: 'luxury' },
  { value: 'Commercial', label: 'commercial' },
  { value: 'Residential', label: 'residential' },
  { value: 'Investment', label: 'investment' },
  { value: 'New Construction', label: 'newConstruction' },
  { value: 'Foreclosures', label: 'foreclosures' },
] as const;

export type AgentSearchField = (typeof AGENT_SEARCH_FIELDS)[number];
export type AgentSpecialization = (typeof AGENT_SPECIALIZATIONS)[number]['value'];

export interface AgentSearch {
  q: string;
  in: AgentSearchField;
  specialization: AgentSpecialization[];
  minRating: (typeof AGENT_RATINGS)[number] | null;
  minExperience: (typeof AGENT_EXPERIENCE)[number] | null;
  price: (typeof AGENT_PRICES)[number] | null;
  licensed: boolean;
  sort: (typeof AGENT_SORTS)[number];
  /** Only agents close to this place: a point, the city's name, or both. */
  near: MapPoint | null;
  city: string;
  area: string;
  /** ISO code; tells cities of the same name apart. */
  country: string;
  /** Only agents who live or work here, in any order; not used together with a place to be near. */
  inCountry: string;
  inCity: string;
}

/** Null puts a value back to its default. */
export type AgentSearchChange = { [K in keyof AgentSearch]?: AgentSearch[K] | null };

export const NO_AGENT_FILTERS: AgentSearchChange = {
  specialization: null, minRating: null, minExperience: null, price: null, licensed: null,
};

export const activeAgentFilters = (search: AgentSearch): number =>
  search.specialization.length +
  [search.minRating, search.minExperience, search.price, search.licensed].filter(Boolean).length;

/** The request for one page of agents. */
export function agentRequest(search: AgentSearch, page: number, limit: number): URLSearchParams {
  const params = new URLSearchParams({ sort: search.sort, page: String(page), limit: String(limit) });
  const text = search.q.trim();
  if (text) params.set('search', text);
  if (text && search.in !== 'all') params.set('in', search.in);
  if (search.specialization.length > 0) params.set('specialization', search.specialization.join(','));
  if (search.minRating) params.set('minRating', String(search.minRating));
  if (search.minExperience) params.set('minExperience', String(search.minExperience));
  if (search.price) params.set('price', search.price);
  if (search.licensed) params.set('licensed', 'true');
  if (hasPlace(search)) {
    if (search.near) params.set('near', writePoint(search.near));
    for (const part of ['city', 'area', 'country'] as const) if (search[part].trim()) params.set(part, search[part].trim());
  } else {
    for (const part of ['inCountry', 'inCity'] as const) if (search[part].trim()) params.set(part, search[part].trim());
  }
  return params;
}

/** A one-tap search: a place is looked up by its name on the button, the rest are filters. */
export interface AgentQuickSearch {
  label: string;
  change: AgentSearchChange | null;
}

const place = (label: string): AgentQuickSearch => ({ label, change: null });
const special = (label: string, value: AgentSpecialization): AgentQuickSearch => ({ label, change: { specialization: [value] } });

/** `label` is a key under `search.quickSearch`. */
export const AGENT_QUICK_SEARCHES: Record<AgentSearchField, AgentQuickSearch[]> = {
  all: [place('belgrade'), place('zagreb'), special('luxury', 'Luxury'), special('commercial', 'Commercial')],
  name: [
    { label: 'topRated', change: { minRating: 4.5 } },
    { label: 'verified', change: { licensed: true } },
    { label: 'expert', change: { minExperience: 10 } },
  ],
  location: ['serbia', 'croatia', 'albania', 'montenegro', 'bosnia'].map(place),
  specialization: [
    special('luxury', 'Luxury'), special('commercial', 'Commercial'),
    special('residential', 'Residential'), special('investment', 'Investment'),
  ],
};
