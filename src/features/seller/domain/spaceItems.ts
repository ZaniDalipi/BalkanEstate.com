import { itemsOfKind, readSpaceItems, type SpaceItem, type SpaceItemKind } from '@/src/shared/property/spaceItems';
import { EXTRA_SPACES, spacesForType } from './extraSpaces';
import { MAX_INCLUDED_PARKING_SPOTS, parkingSpotsMode } from './parkingSpots';

/**
 * The form side of individually listed spaces: one row per balcony, terrace,
 * basement room or parking spot, each with an optional name and area.
 *
 * The form keeps the per-kind count and total area too, always derived from
 * the rows, so everything that reads those (validation, the preview, search)
 * keeps working unchanged.
 */

export interface SpaceFormItem {
  kind: SpaceItemKind;
  /** As typed; blank means the numbered default ("Terrace 2"). */
  name: string;
  /** m²; 0 means not given. */
  area: number;
}

/** The form fields a kind's count and total area are held in. */
export const SPACE_FORM_FIELDS = {
  balcony: { count: 'balconies', area: 'balconyArea' },
  terrace: { count: 'terraces', area: 'terraceArea' },
  basement: { count: 'basementRooms', area: 'basementArea' },
  parking: { count: 'parking_spots', area: 'parkingArea' },
} as const satisfies Record<SpaceItemKind, { count: string; area: string }>;

type CountField = (typeof SPACE_FORM_FIELDS)[SpaceItemKind]['count'];
type AreaField = (typeof SPACE_FORM_FIELDS)[SpaceItemKind]['area'];
export type SpaceTotals = Partial<Record<CountField | AreaField, number>>;
export type SpaceFormValues = { spaceItems: SpaceFormItem[] } & Record<CountField | AreaField, number>;

/** Most rows of each kind a seller may add. */
export const MAX_SPACE_ITEMS: Record<SpaceItemKind, number> = {
  ...(Object.fromEntries(EXTRA_SPACES.map((space) => [space.id, space.maxCount])) as Record<
    Exclude<SpaceItemKind, 'parking'>,
    number
  >),
  parking: MAX_INCLUDED_PARKING_SPOTS,
};

const amount = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;

const round2 = (value: number): number => Math.round(value * 100) / 100;

const blank = (kind: SpaceItemKind, area = 0): SpaceFormItem => ({ kind, name: '', area });

/**
 * A kind's rows, matched to the count the form holds.
 *
 * The count can change without the rows (a listing saved before rows
 * existed, the AI filling "2 parking spots"), so the rows are padded or cut
 * to it. Rows built from nothing share the known total area evenly, so a
 * saved "2 terraces, 30 m²" opens as two 15 m² terraces, not as 0 m².
 */
export const rowsForKind = (
  items: readonly SpaceFormItem[],
  kind: SpaceItemKind,
  count: unknown,
  totalArea: unknown,
): SpaceFormItem[] => {
  const rows = itemsOfKind(items, kind);
  const wanted = Math.min(Math.trunc(amount(count)), MAX_SPACE_ITEMS[kind]);
  if (rows.length >= wanted) return rows.slice(0, wanted);
  const share = rows.length === 0 && wanted > 0 ? round2(amount(totalArea) / wanted) : 0;
  return [...rows, ...Array.from({ length: wanted - rows.length }, () => blank(kind, share))];
};

/**
 * The form values after a kind's rows change: the new rows replace that
 * kind's old ones, and its count and total area follow them.
 */
export const withKindRows = (
  values: SpaceFormValues,
  kind: SpaceItemKind,
  rows: readonly SpaceFormItem[],
): Pick<SpaceFormValues, 'spaceItems'> & SpaceTotals => {
  const kept = rows.slice(0, MAX_SPACE_ITEMS[kind]);
  const { count, area } = SPACE_FORM_FIELDS[kind];
  return {
    spaceItems: [...values.spaceItems.filter((item) => item.kind !== kind), ...kept],
    [count]: kept.length,
    [area]: round2(kept.reduce((sum, row) => sum + amount(row.area), 0)),
  };
};

/** One more row of a kind, unless the kind is full. */
export const addRow = (rows: readonly SpaceFormItem[], kind: SpaceItemKind): SpaceFormItem[] =>
  rows.length >= MAX_SPACE_ITEMS[kind] ? [...rows] : [...rows, blank(kind)];

export const removeRow = (rows: readonly SpaceFormItem[], index: number): SpaceFormItem[] =>
  rows.filter((_, i) => i !== index);

export const updateRow = (
  rows: readonly SpaceFormItem[],
  index: number,
  patch: Partial<Pick<SpaceFormItem, 'name' | 'area'>>,
): SpaceFormItem[] => rows.map((row, i) => (i === index ? { ...row, ...patch } : row));

/** "Does it have one?": yes starts with one row (or keeps those there), no clears them. */
export const rowsAfterToggle = (rows: readonly SpaceFormItem[], kind: SpaceItemKind, on: boolean): SpaceFormItem[] =>
  on ? (rows.length > 0 ? [...rows] : [blank(kind)]) : [];

/** The rows of a saved listing, for the edit form. */
export const spaceFormItemsFrom = (source: { spaceItems?: unknown } | null | undefined): SpaceFormItem[] =>
  readSpaceItems(source?.spaceItems).map((item) => ({ kind: item.kind, name: item.name ?? '', area: item.area ?? 0 }));

/**
 * The rows to submit, for the kinds this listing has: every kind's rows
 * matched to its count, names trimmed, blanks left out.
 */
export const spaceItemsPayload = (
  values: SpaceFormValues,
  kinds: readonly SpaceItemKind[],
): SpaceItem[] =>
  kinds.flatMap((kind) =>
    rowsForKind(values.spaceItems, kind, values[SPACE_FORM_FIELDS[kind].count], values[SPACE_FORM_FIELDS[kind].area])
      .map((row): SpaceItem => {
        const name = row.name.trim();
        const area = amount(row.area);
        return { kind, ...(name && { name }), ...(area > 0 && { area: round2(area) }) };
      }),
  );

/** The kinds a listing of this type lists one by one, in form order. */
export const spaceKindsForType = (propertyType: unknown): SpaceItemKind[] => [
  ...spacesForType(propertyType).map((space) => space.id),
  ...(parkingSpotsMode(propertyType) === 'included' ? (['parking'] as const) : []),
];

/** The form-error key, and scroll anchor, of one row. */
export const spaceItemErrorKey = (kind: SpaceItemKind, index: number): string => `spaceItem-${kind}-${index}`;
