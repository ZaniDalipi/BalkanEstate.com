/**
 * How many listings one sync or preview of a user's feed may fetch.
 *
 * A feed is fetched whole by default: every listing it has, with no cap. A
 * caller can still ask for fewer with `?limit=N`.
 */
export type LimitResult = { ok: true; value: number | undefined } | { ok: false; error: string };

export const parseListingLimit = (raw: unknown): LimitResult => {
  if (raw === undefined || raw === '') return { ok: true, value: undefined };
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  if (!Number.isFinite(n) || n < 1) {
    return { ok: false, error: 'limit must be a positive integer' };
  }
  return { ok: true, value: Math.floor(n) };
};
