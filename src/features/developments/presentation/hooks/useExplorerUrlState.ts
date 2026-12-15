import { useCallback, useEffect, useRef, useState } from 'react';
import { navigate, onRouteChange, replaceQueryString } from '@/src/app/router/navigation';
import { useDebouncedValue } from './useDebouncedValue';
import { UNIT_AVAILABILITY_STATES, type UnitAvailability } from '../../domain/types';
import { EMPTY_CRITERIA, UNIT_FLAGS, type UnitCriteria, type UnitFlag } from '../../domain/unitFilters';

/** Where the explorer is looking: residence (none set) → building → floor, plus the camera view. */
export interface ExplorerNav {
  building?: string;
  floor?: string;
  view?: string;
}

export interface ExplorerUrlState {
  criteria: UnitCriteria;
  nav: ExplorerNav;
}

/** Every query param this hook owns; anything else in the URL (e.g. `unit`) is left alone. */
export const EXPLORER_PARAM_KEYS = [
  'beds', 'baths', 'type', 'feat', 'av', 'or', 'flags', 'ent', 'area', 'floor', 'price', 'b', 'f', 'v',
] as const;

const list = (p: URLSearchParams, key: string): string[] =>
  (p.get(key) ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const ints = (p: URLSearchParams, key: string): number[] =>
  list(p, key).map(Number).filter((n) => Number.isInteger(n) && n >= 0);
const num = (raw: string | undefined): number | undefined => {
  if (raw == null || raw.trim() === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
};
/** `lo~hi`, either side optional (`~` because floor levels can be negative). */
const range = (p: URLSearchParams, key: string): [number | undefined, number | undefined] => {
  const raw = p.get(key);
  if (!raw) return [undefined, undefined];
  const [lo, hi] = raw.split('~');
  return [num(lo), num(hi)];
};

/** Parse the explorer's filters and navigation from a query string. Unknown values are dropped. */
export function parseExplorerSearch(search: string): ExplorerUrlState {
  const p = new URLSearchParams(search);
  const [minArea, maxArea] = range(p, 'area');
  const [minLevel, maxLevel] = range(p, 'floor');
  const [minPrice, maxPrice] = range(p, 'price');
  const criteria: UnitCriteria = {
    ...EMPTY_CRITERIA,
    beds: ints(p, 'beds'),
    baths: ints(p, 'baths'),
    types: list(p, 'type'),
    features: list(p, 'feat'),
    availability: list(p, 'av').filter((s): s is UnitAvailability =>
      (UNIT_AVAILABILITY_STATES as readonly string[]).includes(s)
    ),
    orientations: list(p, 'or'),
    flags: list(p, 'flags').filter((s): s is UnitFlag => (UNIT_FLAGS as readonly string[]).includes(s)),
    entrances: list(p, 'ent'),
    minArea, maxArea, minLevel, maxLevel, minPrice, maxPrice,
  };
  const nav: ExplorerNav = {
    building: p.get('b') || undefined,
    floor: p.get('f') || undefined,
    view: p.get('v') || undefined,
  };
  return { criteria, nav };
}

/** Write the state onto `base` (a query string), preserving params this hook does not own. */
export function buildExplorerSearch({ criteria: c, nav }: ExplorerUrlState, base = ''): string {
  const p = new URLSearchParams(base);
  EXPLORER_PARAM_KEYS.forEach((k) => p.delete(k));
  const setList = (key: string, xs?: ReadonlyArray<string | number>) => {
    if (xs && xs.length) p.set(key, xs.join(','));
  };
  const setRange = (key: string, lo?: number, hi?: number) => {
    if (lo != null || hi != null) p.set(key, `${lo ?? ''}~${hi ?? ''}`);
  };
  setList('beds', c.beds);
  setList('baths', c.baths);
  setList('type', c.types);
  setList('feat', c.features);
  setList('av', c.availability);
  setList('or', c.orientations);
  setList('flags', c.flags);
  setList('ent', c.entrances);
  setRange('area', c.minArea, c.maxArea);
  setRange('floor', c.minLevel, c.maxLevel);
  setRange('price', c.minPrice, c.maxPrice);
  if (nav.building) p.set('b', nav.building);
  if (nav.floor) p.set('f', nav.floor);
  if (nav.view) p.set('v', nav.view);
  return p.toString();
}

const currentSearch = () => (typeof window === 'undefined' ? '' : window.location.search);

/**
 * Explorer filters + navigation, mirrored into the query string so a reload or
 * a shared link lands on the same view. React state is the source of truth and
 * updates immediately; the URL follows 300 ms later with `replaceState` (no
 * history entry per slider tick, no routing pass). Moving between residence,
 * building and floor is different: it pushes a history entry, so the browser's
 * Back button steps back out of a building. Shared by the explorer and the unit
 * grid so both always show the same selection.
 */
export function useExplorerUrlState(delayMs = 300) {
  const [state, setState] = useState<ExplorerUrlState>(() => parseExplorerSearch(currentSearch()));
  const debounced = useDebouncedValue(state, delayMs);
  const latest = useRef(debounced);
  latest.current = debounced;
  const current = useRef(state);
  current.current = state;

  useEffect(() => {
    const next = buildExplorerSearch(debounced, currentSearch());
    if (next !== currentSearch().replace(/^\?/, '')) replaceQueryString(next);
  }, [debounced]);

  // Back/forward (e.g. closing the unit drawer) lands on an entry whose query
  // was written earlier; re-stamp the current selection so the URL never lies.
  useEffect(() => {
    // Back/forward between explorer levels adopts the entry's building/floor/view;
    // filters keep their current value.
    const onPop = () =>
      setTimeout(() => {
        const urlNav = parseExplorerSearch(currentSearch()).nav;
        const sameNav = (a: ExplorerNav, b: ExplorerNav) => a.building === b.building && a.floor === b.floor && a.view === b.view;
        const nav = sameNav(urlNav, latest.current.nav) ? latest.current.nav : urlNav;
        if (!sameNav(nav, current.current.nav)) setState((s) => ({ ...s, nav }));
        const next = buildExplorerSearch({ criteria: latest.current.criteria, nav }, currentSearch());
        if (next !== currentSearch().replace(/^\?/, '')) replaceQueryString(next);
      }, 0);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // A link or `navigate()` elsewhere (the phone's Back stepping up a level, a
  // notification) can change the building/floor in the URL; follow it.
  useEffect(
    () =>
      onRouteChange(() => {
        const urlNav = parseExplorerSearch(currentSearch()).nav;
        const prev = current.current.nav;
        // Only a different building/floor counts: the camera view reaches the URL
        // 300 ms late, so a navigation in that window would carry an old one.
        if (urlNav.building !== prev.building || urlNav.floor !== prev.floor) {
          setState((s) => ({ ...s, nav: urlNav }));
        }
      }),
    []
  );

  const setCriteria = useCallback(
    (criteria: UnitCriteria) => setState((s) => ({ ...s, criteria })),
    []
  );
  const setNav = useCallback((nav: ExplorerNav) => {
    const prev = current.current.nav;
    setState((s) => ({ ...s, nav }));
    // Entering or leaving a building/floor is a step the Back button should undo;
    // switching camera views within one is not, and neither is riding the
    // elevator from floor to floor (Back then leaves the floors for the building).
    if (nav.building !== prev.building || nav.floor !== prev.floor) {
      const qs = buildExplorerSearch({ criteria: current.current.criteria, nav }, currentSearch());
      const floorToFloor = !!prev.floor && !!nav.floor && nav.building === prev.building;
      // The explorer shows its own loading; this is not a page change.
      navigate(`${window.location.pathname}${qs ? `?${qs}` : ''}`, { inPage: true, replace: floorToFloor });
    }
  }, []);

  return { criteria: state.criteria, nav: state.nav, setCriteria, setNav };
}
