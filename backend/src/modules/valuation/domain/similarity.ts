/**
 * Similarity weighting. Each dimension scores 0..1, or null when either side
 * is unknown; the weights of unknown dimensions are dropped and the rest
 * renormalised, so a missing answer neither helps nor hurts a comparable.
 *
 * A characteristic that receives an explicit price adjustment is excluded
 * here (see `excluded`), so the same difference is never counted twice.
 */

import { CATEGORY_RELIABILITY } from './evidence';
import type { Candidate } from './comparableCleaning';
import type { SimilarityWeights } from './config';
import type { Subject } from './subject';

export type Dimension = keyof SimilarityWeights;
export type DimensionScores = Record<Dimension, number | null>;

const CONDITION_RANK: Record<string, number> = { new: 4, excellent: 3, good: 2, fair: 1, 'needs-renovation': 0 };

export interface SimilarityContext {
  subject: Subject;
  subjectSegment: string | null;
  candidateSegment: string | null;
  /** Distance at which location similarity halves, metres. */
  locationHalfDistanceM: number;
  now: Date;
  recencyHalfLifeMonths: number;
  /** Features adjusted explicitly, so not weighed again. */
  excluded: ReadonlySet<'hasParking' | 'hasElevator' | 'seaView'>;
}

const avg = (xs: number[]): number | null => (xs.length === 0 ? null : xs.reduce((s, x) => s + x, 0) / xs.length);

export function scoreDimensions(c: Candidate, ctx: SimilarityContext): DimensionScores {
  const { subject } = ctx;
  const r = c.record;

  let location: number | null = null;
  if (subject.buildingId && r.buildingId === subject.buildingId) location = 1;
  else if (c.distanceM !== null) location = 1 / (1 + (c.distanceM / ctx.locationHalfDistanceM) ** 1.5);
  else if (subject.cityId && r.cityId === subject.cityId) location = 0.3;
  if (location !== null && ctx.subjectSegment !== null && ctx.candidateSegment !== ctx.subjectSegment) location *= 0.35;

  const exactType = r.propertyType === subject.type || (subject.type === 'residential-land' && r.propertyType === 'land');
  const type = exactType ? 1 : 0.6;

  const subjectArea = r.areaBasis === 'land' ? subject.landAreaSqm ?? subject.areaSqm : subject.areaSqm;
  const area = Math.exp(-Math.abs(Math.log(r.areaSqm / subjectArea)) / 0.3);

  const reliability = CATEGORY_RELIABILITY[r.category] * Math.max(0, Math.min(1, r.dataQuality)) * c.qualityFactor;

  const when = r.transactionDate ?? r.observedAt;
  const months = Math.max(0, (ctx.now.getTime() - when.getTime()) / (30.44 * 86_400_000));
  const recency = 0.5 ** (months / ctx.recencyHalfLifeMonths);

  const ca: number[] = [];
  if (subject.condition !== null && r.condition !== null && r.condition in CONDITION_RANK) {
    ca.push(1 - 0.25 * Math.abs(CONDITION_RANK[subject.condition] - CONDITION_RANK[r.condition]));
  }
  if (subject.yearBuilt !== null && r.yearBuilt !== null) ca.push(Math.exp(-Math.abs(subject.yearBuilt - r.yearBuilt) / 20));
  const conditionAge = avg(ca);

  const other: number[] = [];
  if (subject.type === 'apartment' && subject.floor !== null && r.floor !== null) {
    other.push((subject.floor === 0) === (r.floor === 0) ? 1 : 0.5);
  }
  if (!ctx.excluded.has('hasElevator') && subject.hasElevator !== null && r.hasElevator !== null) other.push(subject.hasElevator === r.hasElevator ? 1 : 0.5);
  if (!ctx.excluded.has('hasParking') && subject.hasParking !== null && r.hasParking !== null) other.push(subject.hasParking === r.hasParking ? 1 : 0.5);
  if (!ctx.excluded.has('seaView') && subject.views !== null && r.views !== null) {
    other.push(subject.views.includes('sea') === r.views.includes('sea') ? 1 : 0.4);
  }

  return { location, type, area, reliability, recency, conditionAge, other: avg(other) };
}

/** Weighted mean over known dimensions, 0..1. */
export function combineScores(scores: DimensionScores, weights: SimilarityWeights): number {
  let num = 0;
  let den = 0;
  for (const key of Object.keys(weights) as Dimension[]) {
    const s = scores[key];
    if (s === null) continue;
    num += weights[key] * s;
    den += weights[key];
  }
  return den === 0 ? 0 : num / den;
}

/**
 * Cap any one group's (agency, development, contributor) share of total weight,
 * so one developer's price list cannot become "the market".
 */
export function capGroupShare(
  items: { groupKeys: string[]; weight: number }[],
  maxShare: number,
): { weights: number[]; capped: boolean } {
  const weights = items.map((i) => i.weight);
  let capped = false;
  for (let pass = 0; pass < 6; pass += 1) {
    const total = weights.reduce((s, w) => s + w, 0);
    if (total === 0) break;
    const shares = new Map<string, number>();
    items.forEach((it, idx) => it.groupKeys.forEach((g) => shares.set(g, (shares.get(g) ?? 0) + weights[idx])));
    let changed = false;
    for (const [group, sum] of shares) {
      const others = total - sum;
      if (sum / total <= maxShare + 1e-9 || others <= 0) continue;
      // Scale the group so it holds exactly maxShare of the new total.
      const target = (maxShare * others) / (1 - maxShare);
      const factor = target / sum;
      items.forEach((it, idx) => { if (it.groupKeys.includes(group)) weights[idx] *= factor; });
      changed = true;
      capped = true;
    }
    if (!changed) break;
  }
  return { weights, capped };
}
