/**
 * Balconies, terraces, basements and parking spots listed one by one.
 *
 * A listing still carries a count and a total area per kind (`terraces`,
 * `terraceArea`, …): search and cards read those. The items add what a count
 * cannot say: which terrace is which ("Rooftop", "Garden side") and how big
 * each one is. An item the seller did not name is shown as "Terrace 1",
 * "Terrace 2", … in the reader's own language.
 */

export const SPACE_ITEM_KINDS = ['balcony', 'terrace', 'basement', 'parking'] as const;
export type SpaceItemKind = (typeof SPACE_ITEM_KINDS)[number];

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
