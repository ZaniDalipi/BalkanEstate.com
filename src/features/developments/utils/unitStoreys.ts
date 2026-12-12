/** A home has 1 to 10 storeys of its own (the server checks the same range). */
export const STOREYS_MIN = 1;
export const STOREYS_MAX = 10;

/** Unit types that can be more than one storey high (a villa, a townhouse, a duplex). */
const MULTI_STOREY_TYPES: readonly string[] = ['villa', 'townhouse', 'duplex'];

/** Whether the quick-add form asks how many storeys the new homes have. */
export const asksStoreys = (unitType: string, zone: boolean): boolean => zone || MULTI_STOREY_TYPES.includes(unitType);

export type StoreysResult = { ok: true; value?: number } | { ok: false; error: 'integer' | 'storeysRange' };

/** The storeys typed in a field: empty means "not given". */
export const parseStoreys = (text: string): StoreysResult => {
  const raw = text.trim();
  if (!raw) return { ok: true };
  const n = Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n)) return { ok: false, error: 'integer' };
  if (n < STOREYS_MIN || n > STOREYS_MAX) return { ok: false, error: 'storeysRange' };
  return { ok: true, value: n };
};
