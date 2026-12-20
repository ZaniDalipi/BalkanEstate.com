/**
 * Confidence: how much the evidence supports an automated figure, and which
 * kind of answer is honest to give. Count alone never decides it.
 *
 * The score is an evidence-quality index, not an accuracy. It must not be
 * shown as "87% accurate": accuracy is only known from backtesting against
 * verified sales.
 */

import type { LocationPrecision } from './evidence';
import type { EngineConfig } from './config';

export const VALUATION_STATUSES = [
  'TRANSACTION_BASED_ESTIMATE',
  'ASKING_PRICE_ESTIMATE',
  'LIMITED_MARKET_EVIDENCE',
  'INSUFFICIENT_DATA',
  'UNSUPPORTED_PROPERTY_TYPE',
] as const;
export type ValuationStatus = (typeof VALUATION_STATUSES)[number];

export type EvidenceQuality = 'strong' | 'moderate' | 'limited' | 'insufficient';

export interface EvidenceInputs {
  independentCount: number;
  effectiveSampleSize: number;
  meanLocationSimilarity: number;
  meanSimilarity: number;
  dispersion: number;
  meanRecency: number;
  transactionShare: number;
  locationPrecision: LocationPrecision;
  missingCount: number;
}

const PRECISION_SCORE: Record<LocationPrecision, number> = { exact: 1, street: 0.85, neighbourhood: 0.65, city: 0.35, unknown: 0.2 };

export function evidenceScore(e: EvidenceInputs, config: EngineConfig): number {
  const parts: [number, number][] = [
    [0.15, Math.min(1, e.independentCount / config.thresholds.strongEvidence)],
    [0.15, Math.min(1, e.effectiveSampleSize / 8)],
    [0.15, e.meanLocationSimilarity],
    [0.1, e.meanSimilarity],
    [0.15, 1 - Math.min(1, e.dispersion / config.thresholds.maxDispersion)],
    [0.1, e.meanRecency],
    [0.1, e.transactionShare],
    [0.05, PRECISION_SCORE[e.locationPrecision]],
    [0.05, Math.max(0.4, 1 - 0.08 * e.missingCount)],
  ];
  return Math.round(100 * parts.reduce((s, [w, v]) => s + w * Math.max(0, Math.min(1, v)), 0));
}

export function decideStatus(e: EvidenceInputs, score: number, config: EngineConfig): { status: ValuationStatus; quality: EvidenceQuality } {
  const t = config.thresholds;
  if (e.independentCount < t.minForRange) return { status: 'INSUFFICIENT_DATA', quality: 'insufficient' };
  if (e.dispersion > t.maxDispersion * 1.5 && e.independentCount < t.minForEstimate) {
    return { status: 'INSUFFICIENT_DATA', quality: 'insufficient' };
  }
  if (e.independentCount < t.minForEstimate || score < t.minQualityForEstimate || e.dispersion > t.maxDispersion) {
    return { status: 'LIMITED_MARKET_EVIDENCE', quality: 'limited' };
  }
  const quality: EvidenceQuality = e.independentCount >= t.strongEvidence && score >= 70 ? 'strong' : 'moderate';
  return { status: e.transactionShare >= 0.5 ? 'TRANSACTION_BASED_ESTIMATE' : 'ASKING_PRICE_ESTIMATE', quality };
}

/** Extra width the range gets for what we do not know about the subject. */
export function uncertaintyWidening(precision: LocationPrecision, missingCount: number, limited: boolean, segmentCrossed: boolean): number {
  const precisionPart = { exact: 0, street: 0.02, neighbourhood: 0.05, city: 0.1, unknown: 0.15 }[precision];
  return precisionPart + 0.015 * missingCount + (limited ? 0.1 : 0) + (segmentCrossed ? 0.05 : 0);
}
