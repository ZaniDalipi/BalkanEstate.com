/**
 * What page is on screen, read from the matched route.
 *
 * Replaces `state.activeView` and the `selected*` ids that AppContext used to
 * keep in step with the URL by hand. Each route declares its view in `handle`
 * (see routes.tsx); this hook returns the deepest one that matched, so a
 * component asks "am I on the agents page?" of the router rather than of a copy
 * of it that could drift.
 */

import { useMatches, useParams } from 'react-router-dom';
import type { AppView } from '@/types';
import { describeRoute, type RouteKeys } from './routeKeys';

/** A detail page open "inside" its section — a listing, a profile, a residence. */
export type DetailKind = 'property' | 'agency' | 'agent' | 'business-listing' | 'residence';

export interface RouteHandle {
  /** The section this page belongs to (sidebar highlight, ads, page title). */
  view: AppView;
  /** Set on detail pages. */
  detail?: DetailKind;
  /** Tells apart two screens of one page (a residence and its developer). */
  screen?: string;
  /** Ask search engines not to index the page. */
  noindex?: boolean;
  /** Render without the app chrome (sidebar, header). */
  bare?: boolean;
  /**
   * Params whose change means a different page — the page remounts and scrolls
   * to the top. Params not listed (a tab, a section) swap content in place.
   */
  pageParams?: string[];
  /** Params whose change scrolls to the top without remounting the page. */
  scrollParams?: string[];
}

export interface RouteView extends RouteHandle, Omit<RouteKeys, 'handle'> {
  params: Readonly<Record<string, string | undefined>>;
}

export function useRouteView(): RouteView {
  const matches = useMatches();
  const params = useParams();
  const { handle, ...keys } = describeRoute(matches.map((match) => match.handle), params);
  return { ...handle, ...keys, params };
}
