/** The colour family an offer card takes, read from its admin `gradientFrom` class. */
export type OfferTone = 'slate' | 'purple' | 'cyan' | 'amber' | 'rose';

export function offerTone(gradientFrom: string | undefined): OfferTone {
  const g = gradientFrom || '';
  if (g.includes('slate')) return 'slate';
  if (g.includes('purple')) return 'purple';
  if (g.includes('cyan') || g.includes('blue')) return 'cyan';
  if (g.includes('amber') || g.includes('orange') || g.includes('yellow')) return 'amber';
  return 'rose';
}

/** Whole days until `to` (rounded up, never negative); null without an end date. */
export function daysLeft(to: string | undefined, now: number = Date.now()): number | null {
  if (!to) return null;
  return Math.max(0, Math.ceil((new Date(to).getTime() - now) / 86_400_000));
}

export interface OfferPricing {
  duration7?: number;
  duration14?: number;
  duration28?: number;
  duration30?: number;
  duration90?: number;
}

const DURATIONS = ['7', '14', '28', '30', '90'] as const;

/** The cheapest priced duration (the first on a tie); €0 for 30 days when none is priced. */
export function lowestPrice(p: OfferPricing): { price: number; duration: string } {
  const opts = DURATIONS
    .map((d) => ({ price: p[`duration${d}` as keyof OfferPricing], duration: d as string }))
    .filter((o): o is { price: number; duration: string } => !!o.price);
  if (opts.length === 0) return { price: 0, duration: '30' };
  return opts.reduce((m, o) => (o.price < m.price ? o : m), opts[0]);
}
