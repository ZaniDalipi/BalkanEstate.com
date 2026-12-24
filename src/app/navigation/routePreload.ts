/**
 * Route chunk prefetching.
 *
 * Every page in this app is a lazy chunk, so the first tap on any of them paid
 * for a network round trip before anything could render — the loader everyone
 * saw. Fetching the chunk while the user is still deciding (pointer over a card
 * or a nav row, finger down on it, or simply idle on a results page) usually
 * means the tap resolves synchronously from the module cache and no loader
 * appears at all.
 *
 * That matters twice over now that navigation runs as a paired transition. The
 * browser holds an image of the outgoing page against one of the incoming page,
 * and it captures the incoming one shortly after the view commits — so a route
 * that is still fetching its chunk gets captured as an empty frame, and the
 * real page appears afterwards with no animation at all. A warm chunk is what
 * keeps the arriving page in the shot.
 *
 * The specifiers here resolve to the same modules `App.tsx` hands to `lazy()`,
 * so both share one chunk and the second import is a cache hit.
 */

import type { AppView } from '@/src/shared/types/models';

const importers = {
  propertyDetails: () => import('@/features/property-details/PropertyDetailsPage.page'),
  agencyDetail: () => import('@/src/features/agencies/AgencyDetailPage.page'),
} as const;

export type PreloadableRoute = keyof typeof importers;

/**
 * The page behind each view the sidebar can reach.
 *
 * Only views with a chunk of their own appear here: warming is an optimisation,
 * so an unmapped view is a no-op rather than an error — the navigation itself
 * works either way.
 */
const viewImporters: Partial<Record<AppView, () => Promise<unknown>>> = {
  home: () => import('@/features/home/HomePage.page'),
  search: () => import('@/features/search/SearchPage.page'),
  rentals: () => import('@/features/rental/RentalSearchPage.page'),
  villas: () => import('@/features/villas/VillaSearchPage.page'),
  'explore-cities': () => import('@/src/features/cities/CityRecommendations.page'),
  'saved-searches': () => import('@/features/saved/SavedSearchesPage.page'),
  'saved-properties': () => import('@/features/saved/SavedHomesPage.page'),
  agents: () => import('@/features/agents/AgentsPage.page'),
  agencies: () => import('@/src/features/agencies/AgenciesListPage.page'),
  'business-directory': () => import('@/features/business-directory/BusinessDirectoryPage.page'),
  developments: () => import('@/features/developments/PublicDevelopmentsPage.page'),
  'how-it-works': () => import('@/src/features/how-it-works/HowItWorksPage.page'),
  blog: () => import('@/src/features/blog/BlogPage.page'),
  admin: () => import('@/features/admin/AdminDashboard.page'),
  valuation: () => import('@/features/valuation/ValuationPage.page'),
  'mortgage-calculator': () => import('@/features/financing/HomeFinancingPage.page'),
  analytics: () => import('@/features/analytics/AnalyticsPage.page'),
  inbox: () => import('@/src/features/messaging/InboxPage.page'),
  account: () => import('@/src/features/account/MyAccountPage.page'),
  'create-listing': () => import('@/features/seller/SellerDashboard.page'),
  pricing: () => import('@/features/pricing/PricingPage.page'),
};

const started = new Set<string>();

/** Fetch a chunk once, and never let a failed fetch be the user's problem. */
function warm(key: string, load: () => Promise<unknown>): void {
  if (started.has(key)) return;
  started.add(key);
  // A failure here is not the user's problem — the real navigation retries via
  // lazyWithRetry, which knows how to recover from a stale deploy. Dropping the
  // key lets a later attempt try again rather than assuming it is warm.
  load().catch(() => started.delete(key));
}

/** Start fetching a route's chunk. Safe to call repeatedly and from events. */
export function preloadRoute(route: PreloadableRoute): void {
  warm(route, importers[route]);
}

/**
 * Start fetching the chunk behind a view. Safe to call from a pointer event on
 * every frame of a hover — the first call is the only one that fetches.
 */
export function preloadView(view: AppView): void {
  const load = viewImporters[view];
  if (!load) return;
  warm(`view:${view}`, load);
}

/** Whether a chunk fetch has already been started (used by tests). */
export function isRouteWarm(key: string): boolean {
  return started.has(key);
}

/** Prefetch once the browser is idle, so it never competes with first paint. */
export function preloadRouteWhenIdle(route: PreloadableRoute): void {
  if (typeof window === 'undefined' || started.has(route)) return;
  const run = () => preloadRoute(route);
  const idle = (window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  }).requestIdleCallback;
  if (idle) {
    idle(run, { timeout: 3000 });
  } else {
    // Safari has no requestIdleCallback; a plain delay keeps the fetch off the
    // critical path well enough.
    window.setTimeout(run, 1500);
  }
}

export const routeImporters = importers;
export const __testing = { viewImporters, started };
