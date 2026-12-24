/**
 * AgentMatching: up to three local professionals for a valued property.
 *
 * Scores what is known about each profile; a missing statistic scores a
 * neutral 0.5 (not zero, not a free pass), so a new agent is not buried
 * forever for lacking history. Commission or referral fees play no part in
 * the organic score. Sponsored placements are never mixed into this list.
 */

import { haversineMetres } from '../../../shared/places/places';

export interface MatchingWeights {
  localExperience: number;
  proximity: number;
  specialization: number;
  performance: number;
  responsiveness: number;
  reviews: number;
  language: number;
}

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  localExperience: 0.3,
  proximity: 0.25,
  specialization: 0.15,
  performance: 0.1,
  responsiveness: 0.1,
  reviews: 0.05,
  language: 0.05,
};

export interface AgentCandidate {
  agentId: string;
  userId: string;
  agencyId: string | null;
  name: string;
  agencyName: string | null;
  photoUrl: string | null;
  licenseVerified: boolean;
  active: boolean;
  /** Referral programme state, null when the agent has not joined. */
  participation: { status: 'pending' | 'approved' | 'suspended' | 'opted_out'; capacity: number; openReferrals: number } | null;
  serviceCityIds: string[];
  office: { lat: number; lng: number } | null;
  languages: string[];
  /** Active sale listings of the same category within the local radius. */
  similarListingsNearby: number;
  /** Any active listings within the local radius. */
  listingsNearby: number;
  /** Verified completed sales within the local radius. */
  verifiedSalesNearby: number;
  /** Share of this agent's listings in the subject's category, 0..1, or null. */
  categoryShare: number | null;
  /** Share of listings within ±40% of the subject's estimate, or null. */
  priceSegmentShare: number | null;
  responseRate: number | null;
  medianResponseHours: number | null;
  verifiedReviewCount: number;
  verifiedReviewAverage: number | null;
}

export interface MatchSubject {
  cityId: string | undefined;
  lat?: number;
  lng?: number;
  preferredLanguage: string | null;
}

export type ExclusionReason = 'INACTIVE' | 'UNVERIFIED' | 'SUSPENDED' | 'OPTED_OUT' | 'PENDING_PARTICIPATION' | 'AT_CAPACITY' | 'OUTSIDE_SERVICE_AREA';

export type ReasonCode =
  | { code: 'SIMILAR_LISTINGS_NEARBY'; count: number }
  | { code: 'VERIFIED_SALES_NEARBY'; count: number }
  | { code: 'SERVES_AREA' }
  | { code: 'OFFICE_NEARBY'; distanceKm: number }
  | { code: 'SPEAKS_LANGUAGE'; language: string };

export interface Recommendation {
  agentId: string;
  agencyId: string | null;
  name: string;
  agencyName: string | null;
  photoUrl: string | null;
  verified: boolean;
  score: number;
  officeDistanceKm: number | null;
  similarListingsNearby: number;
  languages: string[];
  reviewAverage: number | null;
  reviewCount: number;
  reasons: ReasonCode[];
  /** Only approved referral participants can receive a consultation request. */
  consultationAvailable: boolean;
}

const LOCAL_RADIUS_M = 5_000;

/** Bayesian average: few reviews pull towards the neutral prior. */
const shrunkRating = (avg: number | null, n: number): number => {
  const prior = 3.5;
  const k = 5;
  const mean = avg === null || n === 0 ? prior : (avg * n + prior * k) / (n + k);
  return (mean - 1) / 4;
};

const saturate = (x: number, half: number): number => x / (x + half);

export function exclusionOf(a: AgentCandidate, s: MatchSubject): ExclusionReason | null {
  if (!a.active) return 'INACTIVE';
  if (!a.licenseVerified) return 'UNVERIFIED';
  const p = a.participation;
  if (p?.status === 'suspended') return 'SUSPENDED';
  if (p?.status === 'opted_out') return 'OPTED_OUT';
  if (p?.status === 'pending') return 'PENDING_PARTICIPATION';
  if (p?.status === 'approved' && p.openReferrals >= p.capacity) return 'AT_CAPACITY';
  const servesCity = !!s.cityId && a.serviceCityIds.includes(s.cityId);
  const officeNear = !!a.office && s.lat !== undefined && s.lng !== undefined
    && haversineMetres(a.office, { lat: s.lat, lng: s.lng }) <= LOCAL_RADIUS_M * 3;
  if (!servesCity && !officeNear && a.listingsNearby === 0) return 'OUTSIDE_SERVICE_AREA';
  return null;
}

export function scoreAgent(a: AgentCandidate, s: MatchSubject, w: MatchingWeights = DEFAULT_MATCHING_WEIGHTS): { score: number; officeDistanceKm: number | null; reasons: ReasonCode[] } {
  const officeM = a.office && s.lat !== undefined && s.lng !== undefined ? haversineMetres(a.office, { lat: s.lat, lng: s.lng }) : null;
  const servesCity = !!s.cityId && a.serviceCityIds.includes(s.cityId);

  const localExperience = 0.7 * saturate(a.similarListingsNearby + a.listingsNearby * 0.3, 4) + 0.3 * saturate(a.verifiedSalesNearby, 2);
  const proximity = Math.max(servesCity ? 0.7 : 0, officeM === null ? 0.4 : 1 / (1 + officeM / 3_000));
  const specialization = a.categoryShare === null ? 0.5 : 0.7 * a.categoryShare + 0.3 * (a.priceSegmentShare ?? 0.5);
  const performance = a.verifiedSalesNearby > 0 ? saturate(a.verifiedSalesNearby, 3) : 0.5;
  const responsiveness = a.responseRate === null
    ? 0.5
    : 0.7 * a.responseRate + 0.3 * (a.medianResponseHours === null ? 0.5 : 1 / (1 + a.medianResponseHours / 12));
  const reviews = shrunkRating(a.verifiedReviewAverage, a.verifiedReviewCount);
  const lang = s.preferredLanguage
    ? (a.languages.some((l) => l.toLowerCase().startsWith(s.preferredLanguage!.toLowerCase())) ? 1 : 0.3)
    : 0.5;

  const score = w.localExperience * localExperience + w.proximity * proximity + w.specialization * specialization
    + w.performance * performance + w.responsiveness * responsiveness + w.reviews * reviews + w.language * lang;

  const reasons: ReasonCode[] = [];
  if (a.similarListingsNearby > 0) reasons.push({ code: 'SIMILAR_LISTINGS_NEARBY', count: a.similarListingsNearby });
  if (a.verifiedSalesNearby > 0) reasons.push({ code: 'VERIFIED_SALES_NEARBY', count: a.verifiedSalesNearby });
  if (servesCity) reasons.push({ code: 'SERVES_AREA' });
  if (officeM !== null && officeM <= LOCAL_RADIUS_M) reasons.push({ code: 'OFFICE_NEARBY', distanceKm: Math.round(officeM / 100) / 10 });
  if (s.preferredLanguage && lang === 1) reasons.push({ code: 'SPEAKS_LANGUAGE', language: s.preferredLanguage });
  return { score: Math.round(score * 1000) / 1000, officeDistanceKm: officeM === null ? null : Math.round(officeM / 100) / 10, reasons };
}

/** Deterministic 32-bit hash for reproducible rotation. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * Rank, then rotate within ties: profiles within `tieBand` of each other are
 * equally qualified, and their order is drawn from `rotationSeed` so the same
 * agent does not always win. Then take one per agency while alternatives exist.
 */
export function recommendAgents(
  candidates: readonly AgentCandidate[],
  subject: MatchSubject,
  opts: { limit?: number; rotationSeed: string; tieBand?: number; weights?: MatchingWeights },
): { recommendations: Recommendation[]; excluded: { agentId: string; reason: ExclusionReason }[] } {
  const limit = opts.limit ?? 3;
  const tieBand = opts.tieBand ?? 0.03;
  const excluded: { agentId: string; reason: ExclusionReason }[] = [];
  const scored: (Recommendation & { tiebreak: number })[] = [];
  for (const a of candidates) {
    const why = exclusionOf(a, subject);
    if (why) { excluded.push({ agentId: a.agentId, reason: why }); continue; }
    const { score, officeDistanceKm, reasons } = scoreAgent(a, subject, opts.weights);
    scored.push({
      agentId: a.agentId, agencyId: a.agencyId, name: a.name, agencyName: a.agencyName, photoUrl: a.photoUrl,
      verified: a.licenseVerified, score, officeDistanceKm, similarListingsNearby: a.similarListingsNearby,
      languages: a.languages, reviewAverage: a.verifiedReviewCount > 0 ? a.verifiedReviewAverage : null, reviewCount: a.verifiedReviewCount,
      reasons, consultationAvailable: a.participation?.status === 'approved',
      tiebreak: hash(`${opts.rotationSeed}:${a.agentId}`),
    });
  }
  // Band scores so near-equal profiles share a rank, then rotate inside the band.
  scored.sort((x, y) => {
    const bx = Math.floor(x.score / tieBand);
    const by = Math.floor(y.score / tieBand);
    return by - bx || x.tiebreak - y.tiebreak;
  });
  const picked: typeof scored = [];
  const agencies = new Set<string>();
  for (const r of scored) {
    if (picked.length >= limit) break;
    if (r.agencyId && agencies.has(r.agencyId)) continue;
    picked.push(r);
    if (r.agencyId) agencies.add(r.agencyId);
  }
  for (const r of scored) {
    if (picked.length >= limit) break;
    if (!picked.includes(r)) picked.push(r);
  }
  return { recommendations: picked.map(({ tiebreak: _t, ...rest }) => rest), excluded };
}
