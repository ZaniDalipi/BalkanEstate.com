import type { RouteHandle } from './useRouteView';

type Params = Readonly<Record<string, string | undefined>>;

const FALLBACK: RouteHandle = { view: 'home' };

function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null && 'view' in value;
}

export interface RouteKeys {
  handle: RouteHandle;
  /** Identity of the page: changes exactly when a different page is shown. */
  pageKey: string;
  /** Changes when the user goes to another page, or from one detail to the next inside it. */
  screenKey: string;
  /** Changes whenever the page should scroll back to the top. */
  scrollKey: string;
}

/** What the matched routes (outermost first) say about the page they show. */
export function describeRoute(handles: unknown[], params: Params): RouteKeys {
  const handle = [...handles].reverse().find(isRouteHandle) ?? FALLBACK;
  const pick = (names?: string[]) => (names ?? []).map((name) => params[name] ?? '').join('/');
  // A detail page without its own `pageParams` (an agent profile, a business
  // listing) is the list page showing one entry: same page, still mounted, so
  // going back finds the list as it was left.
  const pageKey = `${handle.view}:${pick(handle.pageParams)}`;
  return {
    handle,
    pageKey,
    screenKey: [pageKey, handle.detail, handle.screen, pick(handle.scrollParams)].join(':'),
    scrollKey: `${pageKey}:${pick(handle.scrollParams)}`,
  };
}
