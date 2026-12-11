import type { NeighbourhoodTier } from '../../utils/neighbourhoodTiers';

/** Chip colours of each price band on a card's photo. */
export const TIER_CHIP: Record<NeighbourhoodTier, string> = {
  premium: 'bg-red-50 text-red-600',
  midrange: 'bg-neutral-50 text-neutral-700',
  affordable: 'bg-green-50 text-green-700',
};

/** A filter pill on the dark banner, chosen or not (the same pills as the country filter). */
export function bannerPillClass(selected: boolean): string {
  return `min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
    selected ? 'bg-white text-slate-900 shadow-lg' : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/20'
  }`;
}

/** English labels of the bands and the "all" filter, kept as i18n defaultValues. */
export const TIER_DEFAULTS = {
  all: 'All', premium: 'Premium', midrange: 'Mid-range', affordable: 'Affordable',
} as const;
