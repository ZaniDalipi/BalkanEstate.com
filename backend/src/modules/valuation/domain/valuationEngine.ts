/**
 * ValuationEngine: subject + evidence → an explainable, reproducible result.
 *
 * Pure and deterministic: the same subject, records, config and `now` always
 * give the same answer (records are sorted by id before use). No AI, no I/O.
 * When the evidence does not support a figure, the result carries no figure.
 */

import { adjustedPpsqm, learnAdjustments, type LearnedAdjustment } from './adjustments';
import { screenComparables, screenOutliers, type Candidate, type Rejection } from './comparableCleaning';
import { decideStatus, evidenceScore, uncertaintyWidening, type EvidenceQuality, type ValuationStatus } from './confidence';
import type { EngineConfig } from './config';
import { isTransactionEvidence, type EvidenceCategory, type EvidenceRecord } from './evidence';
import { segmentOf } from './marketZones';
import { methodologyFor, type MethodologyId } from './methodology';
import type { MarketProfile } from '../../../shared/places/places';
import { foldPlaceName } from '../../../shared/places/placeNames';
import { scaledRings, type SearchRing } from './searchRings';
import { capGroupShare, combineScores, scoreDimensions, type DimensionScores } from './similarity';
import { effectiveSampleSize, median, weightedMedian, weightedQuantile } from './stats';
import { missingCharacteristics, type Subject } from './subject';

export type LimitationCode =
  | 'ASKING_PRICES_ONLY'
  | 'NO_VERIFIED_TRANSACTIONS'
  | 'APPROXIMATE_LOCATION'
  | 'SEGMENT_CROSSED'
  | 'WIDE_SEARCH_RADIUS'
  | 'HIGH_PRICE_DISPERSION'
  | 'SINGLE_SOURCE_CAPPED'
  | 'ADJUSTMENT_NOT_SUPPORTED_BY_EVIDENCE'
  | 'NO_TIME_ADJUSTMENT'
  | 'RANGE_NOT_CALIBRATED'
  | 'FEW_COMPARABLES';

export interface ComparableView {
  id: string;
  category: EvidenceCategory;
  source: string;
  propertyType: string;
  priceEur: number;
  areaSqm: number;
  ppsqm: number;
  adjustedPpsqm: number;
  /** Normalised share of total weight, 0..1. */
  weight: number;
  similarity: number;
  scores: DimensionScores;
  distanceM: number | null;
  observedAt: string;
  transactionDate?: string;
  bedrooms: number | null;
  yearBuilt: number | null;
  /** ~100 m precision: comparables are shown on a map, never pinpointed. */
  approxLat: number;
  approxLng: number;
  flags: string[];
}

export interface ValuationOutcome {
  status: ValuationStatus;
  methodology: MethodologyId | null;
  unsupportedReason?: string;
  modelVersion: string;
  calculatedAt: string;
  estimate: {
    /** Null for LIMITED_MARKET_EVIDENCE: a range only. */
    value: number | null;
    low: number;
    high: number;
    ppsqm: number;
    /** The range reflects comparable dispersion; it is not a calibrated prediction interval. */
    rangeKind: 'comparable_dispersion';
  } | null;
  evidence: {
    quality: EvidenceQuality;
    score: number;
    independentCount: number;
    effectiveSampleSize: number;
    transactionShare: number;
    dominantCategory: EvidenceCategory | null;
    searchRadiusM: number | null;
    ringReached: string | null;
    dispersion: number | null;
    newestObservation: string | null;
    oldestObservation: string | null;
    medianAgeMonths: number | null;
    segment: string | null;
  };
  comparables: ComparableView[];
  adjustments: { feature: string; effectPct: number; nWith: number; nWithout: number }[];
  factors: { positive: FactorView[]; negative: FactorView[] };
  context: { medianComparableArea: number | null; medianComparableYear: number | null };
  limitations: LimitationCode[];
  missingInformation: string[];
  audit: {
    accepted: { id: string; weight: number; similarity: number }[];
    rejected: Rejection[];
    rings: { id: string; eligible: number; independent: number }[];
  };
}

export interface FactorView {
  code: string;
  effectPct: number;
}

export interface EngineContext {
  profile: MarketProfile | null;
  now: Date;
}

const months = (from: Date, to: Date) => Math.max(0, (to.getTime() - from.getTime()) / (30.44 * 86_400_000));

const roundValue = (v: number): number => (v >= 50_000 ? Math.round(v / 1000) * 1000 : Math.round(v / 100) * 100);

/** Units of one development count at most twice: they are not independent prices. */
function independentCount(cands: readonly Candidate[]): number {
  const perDev = new Map<string, number>();
  let n = 0;
  for (const c of cands) {
    const dev = c.record.developmentId;
    if (!dev) { n += 1; continue; }
    const k = perDev.get(dev) ?? 0;
    if (k < 2) { n += 1; perDev.set(dev, k + 1); }
  }
  return n;
}

function eligibleInRing(ring: SearchRing, c: Candidate, subject: Subject, subjectSegment: string | null, segments: Map<string, string | null>): boolean {
  const sameSegment = subjectSegment === null || segments.get(c.record.id) === subjectSegment;
  switch (ring.kind) {
    case 'building':
      return (!!subject.buildingId && c.record.buildingId === subject.buildingId) || (c.distanceM !== null && c.distanceM <= 30 && subject.locationPrecision === 'exact');
    case 'radius':
      return c.distanceM !== null && ring.radiusM !== undefined && c.distanceM <= ring.radiusM && sameSegment;
    case 'neighbourhood':
      return !!subject.neighbourhood && !!c.record.neighbourhood && foldPlaceName(subject.neighbourhood) === foldPlaceName(c.record.neighbourhood) && sameSegment;
    case 'segment-in-city':
      return !!subject.cityId && c.record.cityId === subject.cityId && sameSegment;
    case 'city':
      return !!subject.cityId && c.record.cityId === subject.cityId;
    default:
      return false;
  }
}

export function runValuation(subject: Subject, records: readonly EvidenceRecord[], config: EngineConfig, ctx: EngineContext): ValuationOutcome {
  const calculatedAt = ctx.now.toISOString();
  const missingInformation = missingCharacteristics(subject);
  const methodology = methodologyFor(subject.type);
  const empty = (status: ValuationStatus, extra: Partial<ValuationOutcome> = {}): ValuationOutcome => ({
    status, methodology: methodology.supported ? methodology.id : null, modelVersion: config.modelVersion, calculatedAt,
    estimate: null,
    evidence: { quality: 'insufficient', score: 0, independentCount: 0, effectiveSampleSize: 0, transactionShare: 0, dominantCategory: null, searchRadiusM: null, ringReached: null, dispersion: null, newestObservation: null, oldestObservation: null, medianAgeMonths: null, segment: null },
    comparables: [], adjustments: [], factors: { positive: [], negative: [] }, context: { medianComparableArea: null, medianComparableYear: null },
    limitations: [], missingInformation, audit: { accepted: [], rejected: [], rings: [] }, ...extra,
  });

  if (!methodology.supported) return empty('UNSUPPORTED_PROPERTY_TYPE', { unsupportedReason: methodology.reason });

  const sorted = [...records].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const { accepted, rejected } = screenComparables(subject, sorted, methodology, config, ctx.now);
  const subjectSegment = segmentOf(subject.cityId, subject.lat, subject.lng);
  const segments = new Map(accepted.map((c) => [c.record.id, segmentOf(c.record.cityId, c.record.lat, c.record.lng)] as const));

  // Progressive search: widen until enough independent evidence.
  const rings = scaledRings(config.rings, ctx.profile, methodology.radiusScale);
  const chosen = new Map<string, Candidate>();
  const ringLog: ValuationOutcome['audit']['rings'] = [];
  let ringReached: SearchRing | null = null;
  for (const ring of rings) {
    for (const c of accepted) if (!chosen.has(c.record.id) && eligibleInRing(ring, c, subject, subjectSegment, segments)) chosen.set(c.record.id, c);
    const ind = independentCount([...chosen.values()]);
    ringLog.push({ id: ring.id, eligible: chosen.size, independent: ind });
    if (chosen.size > 0) ringReached = ring;
    if (ind >= config.targetComparables) break;
  }
  const outliers = screenOutliers([...chosen.values()], config);
  const selected = outliers.kept;
  const indCount = independentCount(selected);
  const auditBase = { rejected: [...rejected, ...outliers.rejected], rings: ringLog };
  if (indCount < config.thresholds.minForRange) {
    return empty('INSUFFICIENT_DATA', {
      evidence: { ...empty('INSUFFICIENT_DATA').evidence, independentCount: indCount, ringReached: ringReached?.id ?? null, segment: subjectSegment },
      limitations: ['FEW_COMPARABLES'],
      audit: { accepted: [], ...auditBase },
    });
  }

  const segmentCrossed = subjectSegment !== null && selected.some((c) => segments.get(c.record.id) !== subjectSegment);

  // First pass weights (without adjusted features) to learn adjustments.
  const simCtx = (c: Candidate, excluded: ReadonlySet<'hasParking' | 'hasElevator' | 'seaView'>) => ({
    subject, subjectSegment, candidateSegment: segments.get(c.record.id) ?? null,
    locationHalfDistanceM: 600 * methodology.radiusScale * (ctx.profile === 'rural' || ctx.profile === 'mountain' ? 3 : 1),
    now: ctx.now, recencyHalfLifeMonths: config.recencyHalfLifeMonths, excluded,
  });
  const firstWeights = selected.map((c) => combineScores(scoreDimensions(c, simCtx(c, new Set())), config.weights) ** 2);
  const { learned, unsupported } = learnAdjustments(subject, selected, firstWeights, config.minPerSideForAdjustment, config.maxAdjustment);
  const excluded = new Set(learned.map((l) => l.feature));

  const scored = selected.map((c) => {
    const scores = scoreDimensions(c, simCtx(c, excluded));
    const similarity = combineScores(scores, config.weights);
    return { c, scores, similarity, adj: adjustedPpsqm(subject, c, learned) };
  });
  const groupItems = scored.map(({ c, similarity }) => ({
    weight: similarity ** 2,
    groupKeys: [c.record.agencyId && `a:${c.record.agencyId}`, c.record.developmentId && `d:${c.record.developmentId}`, c.record.contributorId && `u:${c.record.contributorId}`].filter((k): k is string => !!k),
  }));
  const { weights, capped } = capGroupShare(groupItems, config.maxGroupWeightShare);
  const total = weights.reduce((s, w) => s + w, 0) || 1;
  const norm = weights.map((w) => w / total);

  const points = scored.map((s, i) => ({ value: s.adj, weight: norm[i] }));
  const centre = weightedMedian(points) ?? 0;
  const q1 = weightedQuantile(points, 0.25) ?? centre;
  const q3 = weightedQuantile(points, 0.75) ?? centre;
  const dispersion = centre > 0 ? (q3 - q1) / centre : 1;
  const transactionShare = scored.reduce((s, x, i) => s + (isTransactionEvidence(x.c.record.category) ? norm[i] : 0), 0);
  const ess = effectiveSampleSize(norm);
  const evidenceInputs = {
    independentCount: indCount,
    effectiveSampleSize: ess,
    meanLocationSimilarity: scored.reduce((s, x, i) => s + (x.scores.location ?? 0) * norm[i], 0),
    meanSimilarity: scored.reduce((s, x, i) => s + x.similarity * norm[i], 0),
    dispersion,
    meanRecency: scored.reduce((s, x, i) => s + (x.scores.recency ?? 0) * norm[i], 0),
    transactionShare,
    locationPrecision: subject.locationPrecision,
    missingCount: missingInformation.length,
  };
  const score = evidenceScore(evidenceInputs, config);
  const { status, quality } = decideStatus(evidenceInputs, score, config);
  const limited = status === 'LIMITED_MARKET_EVIDENCE';

  const area = methodology.areaBasis === 'land' ? subject.landAreaSqm ?? subject.areaSqm : subject.areaSqm;
  const widen = uncertaintyWidening(subject.locationPrecision, missingInformation.length, limited, segmentCrossed);
  const lowPp = (weightedQuantile(points, config.rangeQuantiles[0]) ?? centre) * (1 - widen);
  const highPp = (weightedQuantile(points, config.rangeQuantiles[1]) ?? centre) * (1 + widen);
  const estimate = {
    value: limited ? null : roundValue(centre * area),
    low: roundValue(Math.min(lowPp, centre) * area),
    high: roundValue(Math.max(highPp, centre) * area),
    ppsqm: Math.round(centre),
    rangeKind: 'comparable_dispersion' as const,
  };

  const limitations: LimitationCode[] = ['RANGE_NOT_CALIBRATED', 'NO_TIME_ADJUSTMENT'];
  if (transactionShare === 0) limitations.push('NO_VERIFIED_TRANSACTIONS');
  if (transactionShare < 0.5) limitations.push('ASKING_PRICES_ONLY');
  if (subject.locationPrecision !== 'exact' && subject.locationPrecision !== 'street') limitations.push('APPROXIMATE_LOCATION');
  if (segmentCrossed) limitations.push('SEGMENT_CROSSED');
  if (ringReached && (ringReached.kind === 'city' || ringReached.kind === 'segment-in-city' || (ringReached.radiusM ?? 0) >= 5000)) limitations.push('WIDE_SEARCH_RADIUS');
  if (dispersion > config.thresholds.maxDispersion) limitations.push('HIGH_PRICE_DISPERSION');
  if (capped) limitations.push('SINGLE_SOURCE_CAPPED');
  if (unsupported.length > 0) limitations.push('ADJUSTMENT_NOT_SUPPORTED_BY_EVIDENCE');
  if (indCount < config.thresholds.minForEstimate) limitations.push('FEW_COMPARABLES');

  const catWeight = new Map<EvidenceCategory, number>();
  scored.forEach((x, i) => catWeight.set(x.c.record.category, (catWeight.get(x.c.record.category) ?? 0) + norm[i]));
  const dominantCategory = [...catWeight.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const dates = selected.map((c) => c.record.transactionDate ?? c.record.observedAt);
  const newest = new Date(Math.max(...dates.map((d) => d.getTime())));
  const oldest = new Date(Math.min(...dates.map((d) => d.getTime())));

  const factors = toFactors(learned, subject);
  const comparables: ComparableView[] = scored
    .map((x, i) => ({
      id: x.c.record.id, category: x.c.record.category, source: x.c.record.source, propertyType: x.c.record.propertyType,
      priceEur: Math.round(x.c.priceEur), areaSqm: x.c.record.areaSqm, ppsqm: Math.round(x.c.ppsqm), adjustedPpsqm: Math.round(x.adj),
      weight: norm[i], similarity: x.similarity, scores: x.scores,
      distanceM: x.c.distanceM === null ? null : Math.round(x.c.distanceM / 50) * 50,
      observedAt: x.c.record.observedAt.toISOString(), transactionDate: x.c.record.transactionDate?.toISOString(),
      bedrooms: x.c.record.bedrooms, yearBuilt: x.c.record.yearBuilt,
      approxLat: Math.round((x.c.record.lat ?? 0) * 1000) / 1000, approxLng: Math.round((x.c.record.lng ?? 0) * 1000) / 1000,
      flags: x.c.flags,
    }))
    .sort((a, b) => b.weight - a.weight);

  return {
    status, methodology: methodology.id, modelVersion: config.modelVersion, calculatedAt, estimate,
    evidence: {
      quality, score, independentCount: indCount, effectiveSampleSize: Math.round(ess * 10) / 10, transactionShare: Math.round(transactionShare * 100) / 100,
      dominantCategory, searchRadiusM: ringReached?.radiusM ?? null, ringReached: ringReached?.id ?? null,
      dispersion: Math.round(dispersion * 1000) / 1000, newestObservation: newest.toISOString(), oldestObservation: oldest.toISOString(),
      medianAgeMonths: Math.round((median(dates.map((d) => months(d, ctx.now))) ?? 0) * 10) / 10, segment: subjectSegment,
    },
    comparables,
    adjustments: learned.map((l) => ({ feature: l.feature, effectPct: Math.round((Math.exp(l.logEffect) - 1) * 1000) / 10, nWith: l.nWith, nWithout: l.nWithout })),
    factors,
    context: {
      medianComparableArea: median(selected.map((c) => c.record.areaSqm)),
      medianComparableYear: median(selected.map((c) => c.record.yearBuilt).filter((y): y is number => y !== null)),
    },
    limitations,
    missingInformation,
    audit: { accepted: scored.map((x, i) => ({ id: x.c.record.id, weight: norm[i], similarity: x.similarity })), ...auditBase },
  };
}

/** Value factors are only those the local evidence measured. */
function toFactors(learned: readonly LearnedAdjustment[], subject: Subject): ValuationOutcome['factors'] {
  const positive: FactorView[] = [];
  const negative: FactorView[] = [];
  for (const l of learned) {
    const has = l.feature === 'seaView' ? !!subject.views?.includes('sea') : !!subject[l.feature];
    const pct = Math.round((Math.exp(has ? l.logEffect : -l.logEffect) - 1) * 1000) / 10;
    const code = `${has ? 'HAS' : 'LACKS'}_${l.feature.replace(/^has/, '').toUpperCase()}`;
    (pct >= 0 ? positive : negative).push({ code, effectPct: pct });
  }
  return { positive, negative };
}
