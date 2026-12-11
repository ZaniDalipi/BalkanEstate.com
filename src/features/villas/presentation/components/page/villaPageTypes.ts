import type { useVillaSearch } from '../../hooks/useVillaSearch';

/** Everything the villas page's search hook holds; the page parts read from it. */
export type VillaSearchState = ReturnType<typeof useVillaSearch>;

/** Labels for the Available / Sold & rented / Both status toggle, in the market's words. */
export interface StatusOptionLabels { available: string; closed: string; all: string }
