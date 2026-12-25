/**
 * Balconies, terraces, basement rooms and parking spots listed one by one,
 * each with an optional name ("Rooftop") and its own area.
 *
 * The listing's per-kind count and total area (`terraces`, `terraceArea`, …)
 * stay what search and cards read; when a client sends items, those are
 * derived from them here so the two can never disagree.
 *
 * Mirrors `src/shared/property/spaceItems.ts` and the client's
 * `validateSpaceItem`. The kinds are the API contract's, shared with the web app.
 */
import { SPACE_ITEM_KINDS, type SpaceItemKind } from '../../contracts/property';

export { SPACE_ITEM_KINDS };
export type { SpaceItemKind };

export interface SpaceItem {
  kind: SpaceItemKind;
  name?: string;
  area?: number;
}

export const MAX_SPACE_NAME_LENGTH = 40;
export const MAX_SPACE_ITEM_AREA = 2_000;

/** Most of each kind one listing may list; the form's limits. */
export const MAX_SPACE_ITEMS: Record<SpaceItemKind, number> = {
  balcony: 20,
  terrace: 10,
  basement: 20,
  parking: 50,
};

/** The count and total-area fields each kind is summarised in. */
export const SPACE_ITEM_FIELDS: Record<SpaceItemKind, { count: string; area: string }> = {
  balcony: { count: 'balconies', area: 'balconyArea' },
  terrace: { count: 'terraces', area: 'terraceArea' },
  basement: { count: 'basementRooms', area: 'basementArea' },
  parking: { count: 'parking', area: 'parkingArea' },
};

export type SpaceItemsResult =
  | { ok: true; value: SpaceItem[] | undefined }
  | { ok: false; error: string };

const isKind = (value: unknown): value is SpaceItemKind =>
  typeof value === 'string' && (SPACE_ITEM_KINDS as readonly string[]).includes(value);

// eslint-disable-next-line no-control-regex
const UNSAFE_NAME = /[\u0000-\u001f\u007f<>]/;

const parseItem = (entry: unknown, position: number): { ok: true; item: SpaceItem } | { ok: false; error: string } => {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return { ok: false, error: `Space ${position} is not a space.` };
  }
  const { kind, name, area } = entry as Record<string, unknown>;
  if (!isKind(kind)) {
    return { ok: false, error: `Space ${position} must be one of: ${SPACE_ITEM_KINDS.join(', ')}.` };
  }
  if (name !== undefined && name !== null && typeof name !== 'string') {
    return { ok: false, error: `The name of space ${position} must be text.` };
  }
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (trimmed.length > MAX_SPACE_NAME_LENGTH) {
    return { ok: false, error: `The name of space ${position} is longer than ${MAX_SPACE_NAME_LENGTH} characters.` };
  }
  if (UNSAFE_NAME.test(trimmed)) {
    return { ok: false, error: `The name of space ${position} has characters that are not allowed.` };
  }
  if (area !== undefined && area !== null) {
    if (typeof area !== 'number' || !Number.isFinite(area) || area < 0 || area > MAX_SPACE_ITEM_AREA) {
      return { ok: false, error: `The area of space ${position} must be between 0 and ${MAX_SPACE_ITEM_AREA} m².` };
    }
  }
  const size = typeof area === 'number' && area > 0 ? Math.round(area * 100) / 100 : undefined;
  return { ok: true, item: { kind, ...(trimmed && { name: trimmed }), ...(size !== undefined && { area: size }) } };
};

/**
 * The `spaceItems` a client sent. `undefined` (not sent) leaves the stored
 * list alone; `null` or `[]` clears it.
 */
export const parseSpaceItems = (input: unknown): SpaceItemsResult => {
  if (input === undefined) return { ok: true, value: undefined };
  if (input === null) return { ok: true, value: [] };
  if (!Array.isArray(input)) return { ok: false, error: 'spaceItems must be a list.' };

  const items: SpaceItem[] = [];
  for (const [index, entry] of input.entries()) {
    const parsed = parseItem(entry, index + 1);
    if (parsed.ok === false) return parsed;
    items.push(parsed.item);
  }
  for (const kind of SPACE_ITEM_KINDS) {
    const count = items.filter((item) => item.kind === kind).length;
    if (count > MAX_SPACE_ITEMS[kind]) {
      return { ok: false, error: `At most ${MAX_SPACE_ITEMS[kind]} ${kind} spaces can be listed.` };
    }
  }
  return { ok: true, value: items };
};

/**
 * The count and total area of each kind the items list, for the kinds that
 * appear in them. A kind whose items give no area keeps the total sent with
 * it, so "2 terraces, 30 m² together" is not erased by unsized rows.
 */
export const spaceItemTotals = (items: readonly SpaceItem[]): Record<string, number> => {
  const totals: Record<string, number> = {};
  for (const kind of SPACE_ITEM_KINDS) {
    const ofKind = items.filter((item) => item.kind === kind);
    if (ofKind.length === 0) continue;
    const { count, area } = SPACE_ITEM_FIELDS[kind];
    totals[count] = ofKind.length;
    const sum = ofKind.reduce((total, item) => total + (item.area ?? 0), 0);
    if (sum > 0) totals[area] = Math.round(sum * 100) / 100;
  }
  return totals;
};

/**
 * The items a listing of this type keeps: only kinds whose count it still
 * carries. A parking listing *is* parking, so it lists no parking spots.
 */
export const spaceItemsForType = (
  items: readonly SpaceItem[],
  propertyType: unknown,
  keptAttributes: ReadonlySet<string>,
): SpaceItem[] =>
  items.filter((item) =>
    keptAttributes.has(SPACE_ITEM_FIELDS[item.kind].count) && !(item.kind === 'parking' && propertyType === 'parking'),
  );
