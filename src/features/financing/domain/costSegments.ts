export type CostSegmentId = 'ownMoney' | 'principal' | 'interest' | 'expenses';

export interface CostSegment {
  id: CostSegmentId;
  amount: number;
  /** Share of the total, 0–100. */
  sharePct: number;
}

/** Parts of the total cost of buying with financing, for the chart and its text. */
export function costSegments(parts: Record<CostSegmentId, number>): { total: number; segments: CostSegment[] } {
  const order: CostSegmentId[] = ['ownMoney', 'principal', 'interest', 'expenses'];
  const clean = order.map((id) => ({ id, amount: Number.isFinite(parts[id]) && parts[id] > 0 ? parts[id] : 0 }));
  const total = clean.reduce((sum, s) => sum + s.amount, 0);
  const segments = clean
    .filter((s) => s.amount > 0 || s.id !== 'expenses')
    .map((s) => ({ ...s, sharePct: total > 0 ? (s.amount / total) * 100 : 0 }));
  return { total, segments };
}
