import type { MapCluster } from '@/src/shared/geo/mapCluster';
import { parseSearchQuery } from '@/src/shared/search';
import { countryNamed, databaseText, type SearchArea } from './databaseSearch';

/** Listings asked for the map view. As many answers means there may be more. */
export const VIEW_LIMIT = 500;
/** Listings asked for by name, wherever they are. */
export const NAMED_LIMIT = 200;
/** From one step closer the map draws every listing itself, so homes on one spot can be told apart. */
const MAX_CLUSTER_ZOOM = 15;

/**
 * The typed text as the database can count it: `{ text }`, or null when the
 * words ask for something only the page can check ("quotes", -exclusions).
 */
export function countableText(query: string): { text: string | null } | null {
    const { terms, phrases, exclusions } = parseSearchQuery(query);
    if (phrases.length > 0 || exclusions.length > 0) return null;
    const text = databaseText(query);
    return text !== null || terms.length === 0 || countryNamed(query) ? { text } : null;
}

const isFarEnough = (zoom: number | null) => zoom === null || Math.round(zoom) <= MAX_CLUSTER_ZOOM;

/** Could the server count this search, should its view turn out crowded? */
export const canBeCounted = (query: string, zoom: number | null): boolean => isFarEnough(zoom) && countableText(query) !== null;

export interface CrowdFacts {
    query: string;
    /** The text matched nothing and was dropped. */
    isTextRelaxed: boolean;
    /** How many listings came back for the view, and by name. */
    inView: number;
    named: number;
    zoom: number | null;
}

/**
 * What to have counted, or null while every match is loaded and can be drawn.
 * The counts must answer the same question as the pins they replace.
 */
export function crowdQuestion({ query, isTextRelaxed, inView, named, zoom }: CrowdFacts): { text: string | null } | null {
    if (!isFarEnough(zoom)) return null;
    const question = isTextRelaxed ? { text: null } : countableText(query);
    if (!question) return null;
    const isCrowded = question.text === null ? inView >= VIEW_LIMIT : named >= NAMED_LIMIT;
    return isCrowded ? question : null;
}

/** The zoom a view of this size is about at, for a map that has not reported its own. */
export function zoomForArea(area: SearchArea): number {
    const PIXELS_ACROSS = 1000;
    const zoom = Math.log2((360 * PIXELS_ACROSS) / (256 * (area.east - area.west)));
    return Math.min(MAX_CLUSTER_ZOOM, Math.max(3, Math.round(zoom)));
}

interface Spot {
    lat: number;
    lng: number;
}

/** How many matches the pins and bubbles inside `contains` stand for. */
export function countWithin(clusters: readonly MapCluster[], pins: readonly Spot[], contains: (spot: Spot) => boolean): number {
    return clusters.filter(contains).reduce((sum, { count }) => sum + count, 0) + pins.filter(contains).length;
}
