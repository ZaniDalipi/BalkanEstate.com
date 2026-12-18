/**
 * Neighbourhood choices for the location step, from the same data as Explore cities.
 * Only names and centres are used: the area statistics there are not valuation evidence.
 */
import type { WizardDraft } from './wizard';

export interface NeighbourhoodOption { name: string; lat: number; lng: number }

interface SuburbLike { name: string; center?: { lat: number; lng: number } | null }

/** Unique, alphabetical, and only entries with a usable centre. */
export function neighbourhoodOptions(entries: readonly SuburbLike[], locale = 'en'): NeighbourhoodOption[] {
  const seen = new Map<string, NeighbourhoodOption>();
  for (const e of entries) {
    const name = e.name?.trim();
    const c = e.center;
    if (!name || !c || !Number.isFinite(c.lat) || !Number.isFinite(c.lng)) continue;
    const key = name.toLocaleLowerCase(locale);
    if (!seen.has(key)) seen.set(key, { name, lat: c.lat, lng: c.lng });
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, locale));
}

/**
 * Choosing a neighbourhood: the search centres on it unless the user already placed the pin,
 * which is more precise and is kept. Clearing it falls back to the city.
 */
export function applyNeighbourhood(draft: WizardDraft, option: NeighbourhoodOption | null): Partial<WizardDraft> {
  if (draft.pinned) return { neighbourhood: option?.name ?? '' };
  if (!option) return { neighbourhood: '', lat: null, lng: null, precision: 'city' };
  return { neighbourhood: option.name, lat: option.lat, lng: option.lng, precision: 'neighbourhood' };
}

/** The user moved the pin: from now on it is their location, at street precision unless they said more. */
export function applyPin(draft: WizardDraft, lat: number, lng: number): Partial<WizardDraft> {
  const precision = draft.pinned && (draft.precision === 'exact' || draft.precision === 'street') ? draft.precision : 'street';
  return { lat, lng, pinned: true, precision };
}
