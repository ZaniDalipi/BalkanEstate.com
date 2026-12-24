import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import type { ExplorerCountry } from './explorerTypes';

/** Regional-indicator flag for an ISO code (XK renders as Kosovo's flag). */
export const flagEmoji = (code: string): string =>
  [...code.toUpperCase()].map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65)).join('');

/** The market pages spell one slug differently from the app's country key. */
const MARKET_SLUG_BY_KEY: Record<string, string> = { 'bosnia-herzegovina': 'bosnia-and-herzegovina' };

/**
 * The supported countries — the app's `BALKAN_COUNTRIES`, not a second list.
 * Order is the config's own (alphabetical by name), which is also the order
 * of the country buttons.
 */
export const EXPLORER_COUNTRIES: readonly ExplorerCountry[] = Object.entries(BALKAN_COUNTRIES).map(([key, c]) => ({
  key,
  code: c.code,
  name: c.name,
  marketSlug: MARKET_SLUG_BY_KEY[key] ?? key,
  flag: flagEmoji(c.code),
  bounds: c.bounds,
}));

export const findExplorerCountry = (key: string | null | undefined): ExplorerCountry | null =>
  (key && EXPLORER_COUNTRIES.find((c) => c.key === key)) || null;

/** North Macedonia is the hub of the coverage network (where BalkanEstate began). */
export const HUB_COUNTRY_CODE = 'MK';

/**
 * Coverage links drawn between countries. Few on purpose: they say "one
 * platform across the region", not routes or activity.
 */
export const COVERAGE_LINKS: ReadonlyArray<readonly [string, string]> = [
  ['MK', 'AL'], ['MK', 'XK'], ['MK', 'GR'], ['MK', 'BG'], ['MK', 'RS'], ['RS', 'RO'], ['RS', 'HR'],
  // North to south chains: Romania down to Greece, Croatia down to Albania.
  ['RO', 'BG'], ['BG', 'GR'], ['HR', 'BA'], ['BA', 'ME'], ['ME', 'AL'], ['AL', 'GR'],
];
