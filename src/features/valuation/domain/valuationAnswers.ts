/** What the owner told us about the property, read back from a stored valuation. */

import type { ValuationV2 } from './valuationV2Types';

const NUMBERS = ['areaSqm', 'landAreaSqm', 'bedrooms', 'bathrooms', 'floor', 'totalFloors', 'yearBuilt', 'renovationYear'] as const;
const YES_NO = ['hasElevator', 'hasParking', 'hasBalcony', 'hasGarden', 'hasPool'] as const;

export type Answer =
  | { field: (typeof NUMBERS)[number]; kind: 'number'; value: number }
  | { field: 'condition'; kind: 'condition'; value: string }
  | { field: (typeof YES_NO)[number]; kind: 'yesNo'; value: boolean }
  | { field: 'views'; kind: 'views'; value: string[] };

const record = (raw: unknown): Record<string, unknown> => (raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {});
const text = (raw: unknown): string | undefined => (typeof raw === 'string' && raw.trim() ? raw.trim() : undefined);

export function valuedPlace(v: Pick<ValuationV2, 'input' | 'cityName' | 'countryCode' | 'lat' | 'lng'>) {
  const location = record(v.input?.location);
  return { city: text(v.cityName) ?? text(location.city), area: text(location.neighbourhood), country: v.countryCode, lat: v.lat, lng: v.lng };
}

/** The questions that were answered, in the order the wizard asks them. "Don't know" is not an answer. */
export function answersOf(v: Pick<ValuationV2, 'input'>): Answer[] {
  const details = record(v.input?.details);
  const answers: Answer[] = [];
  for (const field of NUMBERS) {
    const value = details[field];
    if (typeof value === 'number' && Number.isFinite(value)) answers.push({ field, kind: 'number', value });
  }
  const condition = text(details.condition);
  if (condition) answers.push({ field: 'condition', kind: 'condition', value: condition });
  for (const field of YES_NO) {
    const value = details[field];
    if (typeof value === 'boolean') answers.push({ field, kind: 'yesNo', value });
  }
  if (Array.isArray(details.views)) {
    answers.push({ field: 'views', kind: 'views', value: details.views.filter((view): view is string => typeof view === 'string') });
  }
  return answers;
}

/** The file name a browser suggests for the saved report: "Valuation Skopje Centar 2026-12-26". */
export const reportFileName = (title: string, v: Parameters<typeof valuedPlace>[0] & Pick<ValuationV2, 'calculatedAt'>): string => {
  const { city, area } = valuedPlace(v);
  return [title, city, area, v.calculatedAt.slice(0, 10)].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]+/g, ' ');
};
