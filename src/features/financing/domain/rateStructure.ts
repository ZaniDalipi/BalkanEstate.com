/**
 * How the nominal rate behaves over the life of the loan. Future rates are
 * always the user's assumptions, never predictions.
 */
export type ReferenceRate = 'EURIBOR_3M' | 'EURIBOR_6M' | 'EURIBOR_12M' | 'OTHER';

export type RateStructure =
  | { kind: 'fixed'; annualRatePct: number }
  | { kind: 'mixed'; initialRatePct: number; fixedMonths: number; laterRatePct: number }
  | { kind: 'variable'; reference: ReferenceRate; referenceRatePct: number; marginPct: number };

/** One stretch of the loan at one rate, starting at payment `fromMonth` (1-based). */
export interface RateSegment {
  fromMonth: number;
  annualRatePct: number;
}

export function rateSegments(structure: RateStructure, months: number): RateSegment[] {
  switch (structure.kind) {
    case 'fixed':
      return [{ fromMonth: 1, annualRatePct: structure.annualRatePct }];
    case 'mixed': {
      const fixed = Math.max(0, Math.round(structure.fixedMonths));
      if (fixed >= months) return [{ fromMonth: 1, annualRatePct: structure.initialRatePct }];
      if (fixed === 0) return [{ fromMonth: 1, annualRatePct: structure.laterRatePct }];
      return [
        { fromMonth: 1, annualRatePct: structure.initialRatePct },
        { fromMonth: fixed + 1, annualRatePct: structure.laterRatePct },
      ];
    }
    case 'variable':
      return [{ fromMonth: 1, annualRatePct: Math.max(0, structure.referenceRatePct + structure.marginPct) }];
  }
}

/** The rate that applies to payment `month` (1-based). */
export function rateAt(segments: RateSegment[], month: number): number {
  let rate = segments[0]?.annualRatePct ?? 0;
  for (const s of segments) if (s.fromMonth <= month) rate = s.annualRatePct;
  return rate;
}

/** Whether a rate change starts at this payment (and the payment must be recalculated). */
export function rateChangesAt(segments: RateSegment[], month: number): boolean {
  return month > 1 && segments.some((s) => s.fromMonth === month);
}
