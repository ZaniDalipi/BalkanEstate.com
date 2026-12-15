import type { HintPage } from './hintCatalog';

/**
 * Which tips belong to the page on screen, from the route's view and its detail
 * kind (`property`, `residence`, … — the router's DetailKind).
 */
export function hintPageFor(view: string, detail?: string): HintPage {
  if (detail === 'property') return 'property';
  if (detail === 'residence') return 'residence';
  if (!detail && view === 'search') return 'search';
  return 'global';
}
