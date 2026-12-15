/**
 * Every tunable of the V2 engine in one object. The weights are initial
 * engineering hypotheses, not validated coefficients: they are versioned with
 * the model so a stored result can always be reproduced with the config that
 * made it, and they are meant to be replaced by backtested values.
 */

import { DEFAULT_RINGS, type SearchRing } from './searchRings';

export const MODEL_VERSION = 'v2.0.0-comparables';

export interface SimilarityWeights {
  location: number;
  type: number;
  area: number;
  reliability: number;
  recency: number;
  conditionAge: number;
  other: number;
}

export interface EngineConfig {
  modelVersion: string;
  weights: SimilarityWeights;
  rings: readonly SearchRing[];
  /** Stop widening once this many independent comparables are found. */
  targetComparables: number;
  thresholds: {
    /** Below this: no estimate at all. */
    minForRange: number;
    /** From this: a point estimate, if quality allows. */
    minForEstimate: number;
    /** From this: may be called strong evidence. */
    strongEvidence: number;
    /** Minimum evidence-quality score (0–100) for a point estimate. */
    minQualityForEstimate: number;
    /** Weighted IQR / median above which the evidence is too dispersed. */
    maxDispersion: number;
  };
  /** Observations older than this are not used. */
  maxAgeMonths: number;
  /** Recency half-life for weighting. */
  recencyHalfLifeMonths: number;
  /** No single agency, development or contributor may carry more weight than this. */
  maxGroupWeightShare: number;
  /** Log-scale robust z beyond which a price is rejected as implausible. */
  outlierRejectZ: number;
  /** Beyond this it is kept but down-weighted (premium properties are real). */
  outlierFlagZ: number;
  /** Learned feature adjustments need this many observations on each side. */
  minPerSideForAdjustment: number;
  /** Bound on any learned adjustment, as a fraction. */
  maxAdjustment: number;
  /** Range quantiles over comparable prices. */
  rangeQuantiles: readonly [number, number];
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  modelVersion: MODEL_VERSION,
  weights: { location: 0.3, type: 0.15, area: 0.15, reliability: 0.15, recency: 0.1, conditionAge: 0.1, other: 0.05 },
  rings: DEFAULT_RINGS,
  targetComparables: 12,
  thresholds: { minForRange: 3, minForEstimate: 6, strongEvidence: 12, minQualityForEstimate: 45, maxDispersion: 0.6 },
  maxAgeMonths: 36,
  recencyHalfLifeMonths: 18,
  maxGroupWeightShare: 0.35,
  outlierRejectZ: 4.5,
  outlierFlagZ: 3,
  minPerSideForAdjustment: 8,
  maxAdjustment: 0.25,
  rangeQuantiles: [0.2, 0.8],
};

/** Merge stored overrides (admin thresholds) onto the defaults. */
export function withOverrides(
  base: EngineConfig,
  overrides: { thresholds?: Partial<EngineConfig['thresholds']>; weights?: Partial<SimilarityWeights> } | undefined,
): EngineConfig {
  if (!overrides) return base;
  return {
    ...base,
    thresholds: { ...base.thresholds, ...(overrides.thresholds ?? {}) },
    weights: { ...base.weights, ...(overrides.weights ?? {}) },
  };
}
