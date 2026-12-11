import type { FinancingCountry } from '../../domain/countries';

/** English defaults; translations live in calculators.json → financing.country.names. */
export const COUNTRY_NAMES: Record<FinancingCountry, string> = {
  AL: 'Albania', MK: 'North Macedonia', GR: 'Greece', BG: 'Bulgaria', RS: 'Serbia',
  ME: 'Montenegro', XK: 'Kosovo', BA: 'Bosnia and Herzegovina', HR: 'Croatia', RO: 'Romania',
};
