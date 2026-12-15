/**
 * The liquid-glass look of the map's search dock (see MapSearchDock), shared by
 * the quick-filter chips and their panels so they read as one bar.
 */
export const GLASS_SURFACE =
  'border border-white/70 bg-white/90 shadow-[0_8px_32px_rgba(15,23,42,0.18)] backdrop-blur-xl';

/** A choice inside a panel (a bedroom count, a property type). */
export function choiceClass(active: boolean): string {
  return `min-h-11 rounded-full px-2 text-sm font-semibold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
    active ? 'bg-primary text-white shadow' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
  }`;
}
