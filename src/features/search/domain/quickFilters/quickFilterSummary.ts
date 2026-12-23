import type { Filters } from '@/src/shared/types';
import { PROPERTY_TYPE_OPTIONS } from '@/src/shared/constants/propertyTypes';

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** A price in a chip's few characters: €950, €120k, €1.2M. */
export function compactPrice(value: number): string {
  if (value >= 1_000_000) return `€${trim(value / 1_000_000)}M`;
  if (value >= 1_000) return `€${trim(value / 1_000)}k`;
  return `€${value}`;
}

const trim = (n: number): string => (Math.round(n * 10) / 10).toString();

/** What the Price chip reads, or null when no price is asked for. */
export function priceSummary(filters: Pick<Filters, 'minPrice' | 'maxPrice'>, t: Translate): string | null {
  const { minPrice: min, maxPrice: max } = filters;
  if (min && max) return `${compactPrice(min)}–${compactPrice(max)}`;
  if (min) return t('search:mapQuickFilters.atLeast', { value: compactPrice(min), defaultValue: '{{value}}+' });
  if (max) return t('search:mapQuickFilters.upTo', { value: compactPrice(max), defaultValue: 'Up to {{value}}' });
  return null;
}

/** What the Beds & baths chip reads (rooms included), or null when none is asked for. */
export function bedsBathsSummary(filters: Pick<Filters, 'beds' | 'baths' | 'livingRooms' | 'minKitchens'>, t: Translate): string | null {
  const parts = [
    filters.beds ? t('search:mapQuickFilters.bedsShort', { count: filters.beds, defaultValue: '{{count}}+ bd' }) : null,
    filters.baths ? t('search:mapQuickFilters.bathsShort', { count: filters.baths, defaultValue: '{{count}}+ ba' }) : null,
    filters.livingRooms ? t('search:mapQuickFilters.livingShort', { count: filters.livingRooms, defaultValue: '{{count}}+ living' }) : null,
    filters.minKitchens ? t('search:mapQuickFilters.kitchensShort', { count: filters.minKitchens, defaultValue: '{{count}}+ kitchen' }) : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(' · ') : null;
}

/** What the Property type chip reads, or null for any type. */
export function propertyTypeSummary(filters: Pick<Filters, 'propertyType'>, t: Translate): string | null {
  const option = PROPERTY_TYPE_OPTIONS.find((entry) => entry.value === filters.propertyType);
  return option ? t(`search:${option.labelKey}`, { defaultValue: option.fallback }) : null;
}

/** A typed number (a price, an area, a year): digits only, so "120.000" and "120 000" both read 120000; empty is no limit. */
export function parseWholeNumber(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  if (digits === '') return null;
  const value = Number.parseInt(digits, 10);
  return value > 0 ? value : null;
}

export type RangeCheck = { ok: true } | { ok: false; error: 'minAboveMax' };

/** A range the search can run: the minimum may not exceed the maximum. */
export function checkRange(min: number | null, max: number | null): RangeCheck {
  return min !== null && max !== null && min > max ? { ok: false, error: 'minAboveMax' } : { ok: true };
}
