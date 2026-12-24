/**
 * ComparableQuality: decide which records may serve as evidence, and keep a
 * reason for every one that may not. Nothing here invents or repairs a price.
 */

import { priceEur, type EvidenceRecord } from './evidence';
import type { Methodology } from './methodology';
import { haversineMetres } from '../../../shared/places/places';
import { mad, median, robustLogZ } from './stats';
import type { Subject } from './subject';
import type { EngineConfig } from './config';

export type RejectionReason =
  | 'SUBJECT_PROPERTY'
  | 'CROSS_BORDER'
  | 'RENTAL'
  | 'TEST_LISTING'
  | 'USAGE_NOT_PERMITTED'
  | 'NEGOTIABLE_NO_PRICE'
  | 'INVALID_PRICE'
  | 'PLACEHOLDER_PRICE'
  | 'UNCONVERTIBLE_CURRENCY'
  | 'INVALID_AREA'
  | 'AREA_BASIS_MISMATCH'
  | 'INCOMPATIBLE_TYPE'
  | 'AREA_NOT_COMPARABLE'
  | 'STALE'
  | 'MISSING_COORDINATES'
  | 'IMPLAUSIBLE_PRICE_PER_SQM'
  | 'DUPLICATE'
  | 'STATISTICAL_OUTLIER';

export interface Candidate {
  record: EvidenceRecord;
  priceEur: number;
  ppsqm: number;
  distanceM: number | null;
  /** Down-weight factor from quality screening (1 = none). */
  qualityFactor: number;
  flags: string[];
}

export interface Rejection {
  id: string;
  reason: RejectionReason;
  duplicateOf?: string;
}

const PLACEHOLDER = /^(1|0|9+|1+|12345\d*|(\d)\2{4,})$/;

const monthsBetween = (a: Date, b: Date): number => Math.abs(b.getTime() - a.getTime()) / (30.44 * 86_400_000);

function areaBasisOk(record: EvidenceRecord, methodology: Extract<Methodology, { supported: true }>): boolean {
  switch (methodology.areaBasis) {
    case 'land':
      return record.areaBasis === 'land';
    case 'building':
      return record.areaBasis === 'building' || record.areaBasis === 'internal' || record.areaBasis === 'gross';
    default:
      return record.areaBasis !== 'land' && record.areaBasis !== 'unknown';
  }
}

/** Same physical unit advertised twice: same spot, same size, same floor. */
function sameUnit(a: Candidate, b: Candidate): boolean {
  const ra = a.record;
  const rb = b.record;
  if (ra.lat === undefined || rb.lat === undefined || ra.lng === undefined || rb.lng === undefined) return false;
  if (haversineMetres({ lat: ra.lat, lng: ra.lng }, { lat: rb.lat, lng: rb.lng }) > 40) return false;
  if (Math.abs(ra.areaSqm - rb.areaSqm) / Math.max(ra.areaSqm, rb.areaSqm) > 0.03) return false;
  if (ra.floor !== null && rb.floor !== null && ra.floor !== rb.floor) return false;
  if (ra.bedrooms !== null && rb.bedrooms !== null && ra.bedrooms !== rb.bedrooms) return false;
  return Math.abs(a.priceEur - b.priceEur) / Math.max(a.priceEur, b.priceEur) <= 0.1;
}

/** Prefer the stronger record of a duplicate pair: transaction over listing, then newer. */
const preferred = (a: Candidate, b: Candidate): Candidate => {
  const rank = (c: Candidate) => (c.record.category.endsWith('TRANSACTION') ? 2 : 1) * 1e13 + c.record.observedAt.getTime();
  return rank(a) >= rank(b) ? a : b;
};

export function screenComparables(
  subject: Subject,
  records: readonly EvidenceRecord[],
  methodology: Extract<Methodology, { supported: true }>,
  config: EngineConfig,
  now: Date,
): { accepted: Candidate[]; rejected: Rejection[] } {
  const rejected: Rejection[] = [];
  const passed: Candidate[] = [];
  const reject = (id: string, reason: RejectionReason, duplicateOf?: string) => rejected.push({ id, reason, duplicateOf });

  for (const r of records) {
    if (subject.ownListingId && (r.id === subject.ownListingId || r.sourceId === subject.ownListingId)) { reject(r.id, 'SUBJECT_PROPERTY'); continue; }
    if (r.countryCode !== subject.countryCode) { reject(r.id, 'CROSS_BORDER'); continue; }
    if (r.listingType !== 'sale') { reject(r.id, 'RENTAL'); continue; }
    if (r.isTest) { reject(r.id, 'TEST_LISTING'); continue; }
    if (!r.usagePermitted) { reject(r.id, 'USAGE_NOT_PERMITTED'); continue; }
    if (r.negotiable && !(r.priceOriginalMinor > 0)) { reject(r.id, 'NEGOTIABLE_NO_PRICE'); continue; }
    if (!(r.priceOriginalMinor > 0) || !Number.isFinite(r.priceOriginalMinor)) { reject(r.id, 'INVALID_PRICE'); continue; }
    if (PLACEHOLDER.test(String(Math.round(r.priceOriginalMinor / 100)))) { reject(r.id, 'PLACEHOLDER_PRICE'); continue; }
    const eur = priceEur(r);
    if (eur === null) { reject(r.id, 'UNCONVERTIBLE_CURRENCY'); continue; }
    if (!(r.areaSqm > 0) || !Number.isFinite(r.areaSqm)) { reject(r.id, 'INVALID_AREA'); continue; }
    if (!areaBasisOk(r, methodology)) { reject(r.id, 'AREA_BASIS_MISMATCH'); continue; }
    if (!methodology.comparableTypes.includes(r.propertyType)) { reject(r.id, 'INCOMPATIBLE_TYPE'); continue; }
    const subjectArea = methodology.areaBasis === 'land' ? subject.landAreaSqm ?? subject.areaSqm : subject.areaSqm;
    const ratio = r.areaSqm / subjectArea;
    if (ratio < methodology.areaRatio[0] || ratio > methodology.areaRatio[1]) { reject(r.id, 'AREA_NOT_COMPARABLE'); continue; }
    const when = r.transactionDate ?? r.observedAt;
    if (monthsBetween(when, now) > config.maxAgeMonths) { reject(r.id, 'STALE'); continue; }
    if (r.lat === undefined || r.lng === undefined) { reject(r.id, 'MISSING_COORDINATES'); continue; }
    const ppsqm = eur / r.areaSqm;
    if (ppsqm < methodology.ppsqmBounds[0] || ppsqm > methodology.ppsqmBounds[1]) { reject(r.id, 'IMPLAUSIBLE_PRICE_PER_SQM'); continue; }
    if (subject.ownListingId === undefined && subject.lat !== undefined && subject.lng !== undefined) {
      // The owner's own advert of this very unit is not independent evidence.
      const d = haversineMetres({ lat: subject.lat, lng: subject.lng }, { lat: r.lat, lng: r.lng });
      const sameFloor = subject.floor === null || r.floor === null || subject.floor === r.floor;
      if (d < 15 && Math.abs(r.areaSqm - subject.areaSqm) / subject.areaSqm < 0.02 && sameFloor && subject.locationPrecision === 'exact') {
        reject(r.id, 'SUBJECT_PROPERTY');
        continue;
      }
    }
    const distanceM = subject.lat !== undefined && subject.lng !== undefined
      ? haversineMetres({ lat: subject.lat, lng: subject.lng }, { lat: r.lat, lng: r.lng })
      : null;
    passed.push({ record: r, priceEur: eur, ppsqm, distanceM, qualityFactor: 1, flags: [] });
  }

  // Duplicates and re-posts: keep one record per physical unit.
  const unique: Candidate[] = [];
  for (const c of passed) {
    const twinIndex = unique.findIndex((u) => sameUnit(u, c));
    if (twinIndex === -1) { unique.push(c); continue; }
    const keep = preferred(unique[twinIndex], c);
    const drop = keep === c ? unique[twinIndex] : c;
    reject(drop.record.id, 'DUPLICATE', keep.record.id);
    unique[twinIndex] = keep;
  }

  return { accepted: unique, rejected };
}

/**
 * Robust outlier screen on log price per m², run on the comparables selected
 * for the subject's own market, never on a whole city: a Blloku flat is not an
 * outlier just because most of Tirana is cheaper. Extreme values are data
 * errors; merely unusual ones are often genuine premium homes and are only
 * down-weighted.
 */
export function screenOutliers(candidates: readonly Candidate[], config: EngineConfig): { kept: Candidate[]; rejected: Rejection[] } {
  const centre = median(candidates.map((c) => c.ppsqm));
  const logMad = mad(candidates.map((c) => Math.log(c.ppsqm)));
  if (centre === null || logMad === null || candidates.length < 5) return { kept: [...candidates], rejected: [] };
  const kept: Candidate[] = [];
  const rejected: Rejection[] = [];
  for (const c of candidates) {
    const z = Math.abs(robustLogZ(c.ppsqm, centre, logMad));
    if (z > config.outlierRejectZ) rejected.push({ id: c.record.id, reason: 'STATISTICAL_OUTLIER' });
    else if (z > config.outlierFlagZ) kept.push({ ...c, qualityFactor: c.qualityFactor * 0.5, flags: [...c.flags, 'PRICE_UNUSUAL_FOR_AREA'] });
    else kept.push(c);
  }
  return { kept, rejected };
}
