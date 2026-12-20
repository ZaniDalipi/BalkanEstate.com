import { EXPLORER_COUNTRIES } from '../domain/explorerCountries';
import { FULL_VIEW } from '../domain/mapProjection';
import type { BalkanExplorer } from './hooks/useBalkanExplorer';

const noop = () => undefined;

/**
 * The explorer at rest with nothing wired: no selection, numbers loading, every
 * action a no-op. The loading stand-in draws the real controls from it, so the
 * live section replaces it without moving a pixel.
 */
export const STATIC_EXPLORER: BalkanExplorer = {
  countries: EXPLORER_COUNTRIES,
  filters: { deal: 'sale', countryKey: null, city: '', propertyType: 'any' },
  selected: null,
  hoveredKey: null,
  setHoveredKey: noop,
  view: FULL_VIEW,
  stats: { status: 'loading' },
  retryStats: noop,
  selectCountry: noop,
  selectCity: noop,
  setDeal: noop,
  setPropertyType: noop,
  reset: noop,
  askedCity: null,
  askCity: noop,
  dismissCity: noop,
  confirmCity: noop,
  submit: noop,
  exploreProperties: noop,
  exploreOnMap: noop,
};
