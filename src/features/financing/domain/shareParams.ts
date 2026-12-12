/**
 * Non-sensitive values only: price, own-money share, years and rate. Income,
 * debts and expenses are never put in a shared link.
 */
export interface ShareableScenario {
  price: number;
  downPct: number;
  years: number;
  ratePct: number;
}

const KEYS = { price: 'fp', downPct: 'fd', years: 'fy', ratePct: 'fr' } as const;

export function toShareParams(s: ShareableScenario): URLSearchParams {
  const p = new URLSearchParams();
  p.set(KEYS.price, String(Math.round(s.price * 100) / 100));
  p.set(KEYS.downPct, String(Math.round(s.downPct * 100) / 100));
  p.set(KEYS.years, String(s.years));
  p.set(KEYS.ratePct, String(s.ratePct));
  return p;
}

/** Reads a shared scenario; anything missing or out of range is rejected whole. */
export function fromShareParams(params: URLSearchParams): ShareableScenario | null {
  const read = (k: string): number | null => {
    const raw = params.get(k);
    if (raw === null || raw.trim() === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  };
  const price = read(KEYS.price);
  const downPct = read(KEYS.downPct);
  const years = read(KEYS.years);
  const ratePct = read(KEYS.ratePct);
  if (price === null || downPct === null || years === null || ratePct === null) return null;
  if (price <= 0 || price > 1e9 || downPct < 0 || downPct > 100) return null;
  if (!Number.isInteger(years) || years < 1 || years > 40 || ratePct < 0 || ratePct > 30) return null;
  return { price, downPct, years, ratePct };
}
