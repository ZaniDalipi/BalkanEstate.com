import type { PublicUnit } from '../types';
import { UNIT_FLAGS, unitHasFlag } from './unitFilters';
import { isHome } from './residenceStory';
import { hasTour } from '../virtual-tour/domain/tourRooms';

/** A short highlight on a unit card, as an i18n key with its English default. */
export interface UnitHighlight {
  key: string;
  defaultValue: string;
}

const FLAG_TEXT: Record<string, string> = { terrace: 'Terrace', balcony: 'Balcony', duplex: 'Duplex', penthouse: 'Penthouse', furnished: 'Furnished' };
/** Features worth a badge that the derived flags don't already cover. */
const FEATURE_TEXT: Record<string, string> = { sea_view: 'Sea view', garden: 'Garden', corner: 'Corner unit', two_sided: 'Two-sided', smart_home: 'Smart home', parking: 'Parking', storage: 'Storage' };

/**
 * What a unit card highlights, most telling first: a 360° tour, then the
 * apartment's characteristics (terrace, balcony…), then its features (sea
 * view…). At most `max`, never two of the same.
 */
export const unitHighlights = (u: PublicUnit, max = 3): UnitHighlight[] => {
  const out: UnitHighlight[] = [];
  if (hasTour(u)) out.push({ key: 'explorer.tour.label', defaultValue: '360° tour' });
  for (const flag of UNIT_FLAGS) {
    if (unitHasFlag(u, flag)) out.push({ key: `explorer.flag.${flag}`, defaultValue: FLAG_TEXT[flag] });
  }
  for (const f of u.features ?? []) {
    if (FEATURE_TEXT[f]) out.push({ key: `feature.${f}`, defaultValue: FEATURE_TEXT[f] });
  }
  return out.slice(0, max);
};

/** Bedrooms belong on a home's card only; a shop or a parking spot has none to show. */
export const showsBedrooms = (u: PublicUnit): boolean => isHome(u) && typeof u.beds === 'number';

/** "southWest" / "South-West" → "southwest": the key the orientation texts use. */
export const orientationKey = (value: string): string => value.replace(/[\s_-]+/g, '').toLowerCase();
