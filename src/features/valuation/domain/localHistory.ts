/**
 * Device history must not expose one person's address to another account on
 * the same device. Entries are kept without street address or coordinates;
 * city, type, area and the estimate are enough to recognise a valuation.
 */

export function withoutLocationDetail<T extends { address?: unknown; lat?: unknown; lng?: unknown }>(entry: T): T {
  const { address: _a, lat: _lat, lng: _lng, ...rest } = entry;
  return rest as T;
}
