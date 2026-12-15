/**
 * Whether a listing has a balcony, a terrace or a basement, and whether it
 * matches a yes/no search filter for one.
 *
 * Listings saved before these counts existed have no `balconies`, `terraces`
 * or `basementRooms` at all; they read as "none stated" rather than failing.
 * Saved searches stored before these filters existed have no `hasTerrace` or
 * `hasBasement` key; an absent filter means "any", like `null`.
 */

/** The parts of a listing these checks read. */
export interface ExtraSpaceFacts {
  hasBalcony?: boolean;
  balconies?: number;
  terraces?: number;
  basementRooms?: number;
}

export type ExtraSpaceKind = 'balcony' | 'terrace' | 'basement';

const counted = (n: number | undefined): boolean => Number(n) > 0;

/** A listing has a balcony when it is ticked or at least one is counted. */
export function listingHasBalcony(p: ExtraSpaceFacts): boolean {
  return p.hasBalcony === true || counted(p.balconies);
}

export function listingHasTerrace(p: ExtraSpaceFacts): boolean {
  return counted(p.terraces);
}

export function listingHasBasement(p: ExtraSpaceFacts): boolean {
  return counted(p.basementRooms);
}

export function listingHasSpace(kind: ExtraSpaceKind, p: ExtraSpaceFacts): boolean {
  if (kind === 'balcony') return listingHasBalcony(p);
  if (kind === 'terrace') return listingHasTerrace(p);
  return listingHasBasement(p);
}

/**
 * Whether a listing passes a yes/no filter for one space.
 * `null` or absent: any listing. `true`: listings that have it.
 * `false`: listings that don't state having it.
 */
export function spaceFilterMatches(
  wanted: boolean | null | undefined,
  kind: ExtraSpaceKind,
  p: ExtraSpaceFacts,
): boolean {
  if (wanted == null) return true;
  return listingHasSpace(kind, p) === wanted;
}
