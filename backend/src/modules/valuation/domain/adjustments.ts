/**
 * ValuationAdjustment: price differences learned from the local evidence
 * itself, never assumed. A feature is adjusted only when the subject's value
 * is known and enough comparables exist on both sides; otherwise it is left
 * out and the result says so.
 */

import type { Candidate } from './comparableCleaning';
import { weightedMedian } from './stats';
import type { Subject } from './subject';

export type AdjustableFeature = 'hasParking' | 'hasElevator' | 'seaView';

export interface LearnedAdjustment {
  feature: AdjustableFeature;
  /** Log-ratio of price per m² with vs without the feature. */
  logEffect: number;
  nWith: number;
  nWithout: number;
}

const featureOf = (c: Candidate, f: AdjustableFeature): boolean | null => {
  if (f === 'seaView') return c.record.views === null ? null : c.record.views.includes('sea');
  return c.record[f];
};
const subjectFeature = (s: Subject, f: AdjustableFeature): boolean | null => {
  if (f === 'seaView') return s.views === null ? null : s.views.includes('sea');
  return s[f];
};

export function learnAdjustments(
  subject: Subject,
  candidates: readonly Candidate[],
  weights: readonly number[],
  minPerSide: number,
  maxAdjustment: number,
): { learned: LearnedAdjustment[]; unsupported: AdjustableFeature[] } {
  const learned: LearnedAdjustment[] = [];
  const unsupported: AdjustableFeature[] = [];
  const features: AdjustableFeature[] = subject.type === 'apartment' ? ['hasParking', 'hasElevator', 'seaView'] : ['hasParking', 'seaView'];
  for (const f of features) {
    const subjectValue = subjectFeature(subject, f);
    if (subjectValue === null) continue;
    const withF = candidates.map((c, i) => ({ c, w: weights[i] })).filter(({ c }) => featureOf(c, f) === true);
    const without = candidates.map((c, i) => ({ c, w: weights[i] })).filter(({ c }) => featureOf(c, f) === false);
    const differs = candidates.some((c) => { const v = featureOf(c, f); return v !== null && v !== subjectValue; });
    if (!differs) continue;
    if (withF.length < minPerSide || without.length < minPerSide) { unsupported.push(f); continue; }
    const a = weightedMedian(withF.map(({ c, w }) => ({ value: c.ppsqm, weight: w })));
    const b = weightedMedian(without.map(({ c, w }) => ({ value: c.ppsqm, weight: w })));
    if (a === null || b === null) { unsupported.push(f); continue; }
    const bound = Math.log(1 + maxAdjustment);
    const logEffect = Math.max(-bound, Math.min(bound, Math.log(a / b)));
    learned.push({ feature: f, logEffect, nWith: withF.length, nWithout: without.length });
  }
  return { learned, unsupported };
}

/** A comparable's price per m², restated as if it matched the subject on each learned feature. */
export function adjustedPpsqm(subject: Subject, c: Candidate, learned: readonly LearnedAdjustment[]): number {
  let logShift = 0;
  for (const adj of learned) {
    const s = subjectFeature(subject, adj.feature);
    const v = featureOf(c, adj.feature);
    if (s === null || v === null || s === v) continue;
    logShift += s ? adj.logEffect : -adj.logEffect;
  }
  return c.ppsqm * Math.exp(logShift);
}
