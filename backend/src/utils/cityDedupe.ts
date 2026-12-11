/**
 * One entry per city.
 *
 * The same city can be stored twice: two seeds racing each other, or an admin
 * adding "Vlorë" next to the seeded "Vlore". These helpers pick the record to
 * keep, so lists never show a city twice.
 */

/** Case-, accent- and spacing-insensitive identity of a city. */
export function cityKey(city: string, country: string): string {
  const norm = (s: string) =>
    s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  return `${norm(city)}|${norm(country)}`;
}

export interface CityRecordLike {
  city: string;
  country: string;
  featured?: boolean;
  dataSource?: string;
  lastUpdated?: Date | string;
  listingsCount?: number;
}

function time(value: Date | string | undefined): number {
  if (!value) return 0;
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? t : 0;
}

/**
 * The better of two records for the same city: featured first, then real
 * data over the fallback seed ('manual'), then the most recently updated.
 */
export function preferCityRecord<T extends CityRecordLike>(a: T, b: T): T {
  if (!!a.featured !== !!b.featured) return a.featured ? a : b;
  const aReal = a.dataSource !== 'manual';
  const bReal = b.dataSource !== 'manual';
  if (aReal !== bReal) return aReal ? a : b;
  return time(b.lastUpdated) > time(a.lastUpdated) ? b : a;
}

/** Keep one record per city, in the order the first copy appeared. */
export function dedupeCities<T extends CityRecordLike>(records: readonly T[]): T[] {
  const kept = new Map<string, T>();
  for (const record of records) {
    const key = cityKey(record.city, record.country);
    const existing = kept.get(key);
    kept.set(key, existing ? preferCityRecord(existing, record) : record);
  }
  // Re-walk to keep the list's sort order, with the chosen record per city.
  const seen = new Set<string>();
  const out: T[] = [];
  for (const record of records) {
    const key = cityKey(record.city, record.country);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(kept.get(key)!);
  }
  return out;
}

/** The ids to delete so each city keeps one record. */
export function duplicateIdsToRemove<T extends CityRecordLike & { _id: unknown }>(records: readonly T[]): unknown[] {
  const keepIds = new Set(dedupeCities(records).map(r => String(r._id)));
  return records.filter(r => !keepIds.has(String(r._id))).map(r => r._id);
}
