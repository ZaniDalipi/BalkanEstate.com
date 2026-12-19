import { DEVELOPMENT_CONSTRUCTION_STATUSES, type DevelopmentBuilding, type DevelopmentConstructionStatus, type PublicUnit, type UnitsSummary } from '../types';
import { unitArea } from './unitFilters';

/**
 * The numbers the residence page tells its story with: the big figures, the
 * apartment types and the description split into a lead and the rest. Pure,
 * so the page's sections stay thin.
 */

/** Unit types that are not a home (sold alongside one, or a business space). */
const NOT_A_HOME = new Set(['parking', 'storage', 'office', 'retail', 'commercial']);

export const isHome = (u: Pick<PublicUnit, 'unitType'>): boolean => !NOT_A_HOME.has(u.unitType);

export interface NumberRange {
  min: number;
  max: number;
}

export const rangeOf = (values: Array<number | null | undefined>): NumberRange | null => {
  const nums = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
  return nums.length ? { min: Math.min(...nums), max: Math.max(...nums) } : null;
};

/** A price a buyer may see: set, and not withheld. */
const shownPrice = (u: PublicUnit): number | undefined => (u.priceOnRequest ? undefined : u.price);

export interface ResidenceFigures {
  buildings: number;
  homes: number;
  available: number;
  /** The tallest building's storeys, when any building says. */
  maxFloors: number | null;
  area: NumberRange | null;
  priceFrom: number | null;
  pricePerSqmFrom: number | null;
}

export const residenceFigures = (
  units: PublicUnit[],
  buildings: Pick<DevelopmentBuilding, 'totalFloors'>[],
  summary?: UnitsSummary
): ResidenceFigures => {
  const homes = units.filter(isHome);
  const available = homes.filter((u) => u.availability === 'available');
  const forPrice = available.length ? available : homes;
  return {
    buildings: buildings.length,
    homes: homes.length || summary?.total || 0,
    available: homes.length ? available.length : summary?.available ?? 0,
    maxFloors: rangeOf(buildings.map((b) => b.totalFloors))?.max ?? null,
    area: rangeOf(homes.map(unitArea)),
    priceFrom: rangeOf(forPrice.map(shownPrice))?.min ?? summary?.priceMin ?? null,
    pricePerSqmFrom: rangeOf(forPrice.map((u) => (u.priceOnRequest ? undefined : u.pricePerSqm)))?.min ?? null,
  };
};

export interface UnitMixRow {
  /** 0 is a studio. */
  beds: number;
  total: number;
  available: number;
  area: NumberRange | null;
  /** Lowest shown price among the available ones (all of them when none is available). */
  priceFrom: number | null;
  /** A typical floor plan: an available home's, else any one's; null when none has a plan. */
  plan: string | null;
}

/** A home's bedrooms: its own count, else 0 for a studio; null when it doesn't say. */
const bedroomsOf = (u: PublicUnit): number | null => u.beds ?? (u.unitType === 'studio' ? 0 : null);

/** The residence's homes grouped by bedrooms, fewest first. */
export const unitMix = (units: PublicUnit[]): UnitMixRow[] => {
  const groups = new Map<number, PublicUnit[]>();
  for (const u of units) {
    if (!isHome(u)) continue;
    const beds = bedroomsOf(u);
    if (beds === null) continue;
    groups.set(beds, [...(groups.get(beds) ?? []), u]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([beds, group]) => {
      const available = group.filter((u) => u.availability === 'available');
      return {
        beds,
        total: group.length,
        available: available.length,
        area: rangeOf(group.map(unitArea)),
        priceFrom: rangeOf((available.length ? available : group).map(shownPrice))?.min ?? null,
        plan: (available.find((u) => u.floorplan?.url) ?? group.find((u) => u.floorplan?.url))?.floorplan?.url ?? null,
      };
    });
};

/** The description's first paragraph (the lead) and the paragraphs after it. */
export const splitLead = (text?: string): { lead: string; rest: string[] } => {
  const paragraphs = (text ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return { lead: paragraphs[0] ?? '', rest: paragraphs.slice(1) };
};

/** Where a status sits on the way from plans to keys: 0 … 3. */
export const constructionStage = (status: DevelopmentConstructionStatus): number =>
  Math.max(0, DEVELOPMENT_CONSTRUCTION_STATUSES.indexOf(status));

/** Ease-out for counting a figure up: quick start, gentle landing. */
export const countUpValue = (target: number, elapsedMs: number, durationMs: number): number => {
  if (durationMs <= 0 || elapsedMs >= durationMs) return target;
  const t = Math.max(0, elapsedMs / durationMs);
  return Math.round(target * (1 - (1 - t) ** 3));
};

export type ResidenceChapter = 'overview' | 'gallery' | 'types' | 'details' | 'specs' | 'timeline' | 'payment' | 'amenities' | 'buildings' | 'units' | 'location';

/**
 * The page's chapters in reading order, numbered "01", "02", … so the
 * numbers stay consecutive whichever of them a residence has.
 */
export const residenceChapters = (has: {
  gallery?: boolean;
  types: boolean;
  specs?: boolean;
  timeline?: boolean;
  payment?: boolean;
  amenities: boolean;
  buildings: boolean;
  location: boolean;
}): Map<ResidenceChapter, string> => {
  const optional: Array<[ResidenceChapter, boolean | undefined]> = [
    ['overview', true],
    ['gallery', has.gallery],
    ['types', has.types],
    ['details', true],
    ['specs', has.specs],
    ['timeline', has.timeline],
    ['payment', has.payment],
    ['amenities', has.amenities],
    ['buildings', has.buildings],
    ['units', true],
    ['location', has.location],
  ];
  const order = optional.filter(([, shown]) => shown).map(([id]) => id);
  return new Map(order.map((id, i) => [id, String(i + 1).padStart(2, '0')]));
};

/** Whether the residence has a map position. */
export const hasCoordinates = (d: { lat?: number; lng?: number }): boolean =>
  typeof d.lat === 'number' && typeof d.lng === 'number' && Number.isFinite(d.lat) && Number.isFinite(d.lng);

/** The full-screen hero picture (tablets and up), which the contact bar stays off. */
export const HERO_STAGE_ID = 'residence-hero';

/**
 * Whether the phone contact bar shows: always, so calling or asking is one
 * tap away, except while the contact section itself is on screen, and while
 * the full-screen hero (a tablet) still covers the lower part of the screen:
 * its own bar has "Call" and "View apartments", and the contact bar would sit
 * on its availability legend.
 */
export const contactBarVisible = (contactTop: number | null, viewportHeight: number, heroBottom: number | null = null): boolean =>
  (contactTop === null || contactTop > viewportHeight) && (heroBottom === null || heroBottom < viewportHeight * 0.6);
