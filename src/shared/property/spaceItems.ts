/**
 * Balconies, terraces, basements and parking spots listed one by one.
 *
 * A listing still carries a count and a total area per kind (`terraces`,
 * `terraceArea`, …): search and cards read those. The items add what a count
 * cannot say: which terrace is which ("Rooftop", "Garden side") and how big
 * each one is. An item the seller did not name is shown as "Terrace 1",
 * "Terrace 2", … in the reader's own language.
 */

import { SPACE_ITEM_KINDS, type SpaceItemKind } from '@/backend/src/contracts/property';

// The kinds are the API contract's list.
export { SPACE_ITEM_KINDS };
export type { SpaceItemKind };

export interface SpaceItem {
  kind: SpaceItemKind;
  /** The seller's own name; empty means "use the numbered default". */
  name?: string;
  /** This one's area in m²; absent when not given. */
  area?: number;
}

/** Longest name a seller may give one space. */
export const MAX_SPACE_NAME_LENGTH = 40;

/** Largest believable area of one balcony, terrace, basement or spot, in m². */
export const MAX_SPACE_ITEM_AREA = 2_000;

/** The count and total-area attributes each kind is summarised in. */
export const SPACE_ITEM_FIELDS: Record<SpaceItemKind, { count: string; area: string }> = {
  balcony: { count: 'balconies', area: 'balconyArea' },
  terrace: { count: 'terraces', area: 'terraceArea' },
  basement: { count: 'basementRooms', area: 'basementArea' },
  parking: { count: 'parking', area: 'parkingArea' },
};

export const isSpaceItemKind = (value: unknown): value is SpaceItemKind =>
  typeof value === 'string' && (SPACE_ITEM_KINDS as readonly string[]).includes(value);

const positiveArea = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;

/**
 * The items of a saved listing, as the API sent them. Anything that is not a
 * recognisable item is skipped rather than shown half-read.
 */
export const readSpaceItems = (value: unknown): SpaceItem[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): SpaceItem[] => {
    if (!entry || typeof entry !== 'object') return [];
    const { kind, name, area } = entry as Record<string, unknown>;
    if (!isSpaceItemKind(kind)) return [];
    const trimmed = typeof name === 'string' ? name.trim() : '';
    const size = positiveArea(area);
    return [{ kind, ...(trimmed && { name: trimmed }), ...(size !== undefined && { area: size }) }];
  });
};

export const itemsOfKind = <T extends { kind: SpaceItemKind }>(items: readonly T[], kind: SpaceItemKind): T[] =>
  items.filter((item) => item.kind === kind);

/**
 * What one space is called: the seller's name, or the numbered default the
 * caller words for its language (`n` counts from 1 within the kind).
 */
export const spaceItemName = (
  item: Pick<SpaceItem, 'name'>,
  indexInKind: number,
  defaultName: (n: number) => string,
): string => item.name?.trim() || defaultName(indexInKind + 1);

/** True when the items say more than the per-kind counts do: a name or a size. */
export const spaceItemsSayMore = (items: readonly SpaceItem[] | undefined): items is readonly SpaceItem[] =>
  Array.isArray(items) && items.some((item) => item.name || item.area);

export interface SpaceGroup {
  kind: SpaceItemKind;
  items: SpaceItem[];
  /** Sum of the sizes given, in m², rounded to 2 decimals; 0 when none were. */
  totalArea: number;
}

/** The items by kind, in display order, leaving out kinds with none. */
export const groupSpaceItems = (items: readonly SpaceItem[]): SpaceGroup[] =>
  SPACE_ITEM_KINDS.flatMap((kind) => {
    const ofKind = itemsOfKind(items, kind);
    if (ofKind.length === 0) return [];
    const total = ofKind.reduce((sum, item) => sum + (item.area ?? 0), 0);
    return [{ kind, items: ofKind, totalArea: Math.round(total * 100) / 100 }];
  });

/**
 * The count and total-area attributes the grouped list already shows, so a
 * details grid can leave them out instead of saying the same thing twice.
 */
export const attributesShownBySpaceGroups = (items: readonly SpaceItem[] | undefined): Set<string> => {
  if (!spaceItemsSayMore(items)) return new Set();
  return new Set(
    // The total area only when the card can give it; otherwise the stored
    // total stays in the grid rather than vanish.
    groupSpaceItems(items).flatMap(({ kind, totalArea }) =>
      totalArea > 0 ? [SPACE_ITEM_FIELDS[kind].count, SPACE_ITEM_FIELDS[kind].area] : [SPACE_ITEM_FIELDS[kind].count],
    ),
  );
};
