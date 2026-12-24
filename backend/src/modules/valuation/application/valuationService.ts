/**
 * Valuation V2 use cases: create, read (owner only), recalculate, feedback,
 * alerts, deletion. Orchestrates the pure engine with the repositories.
 */

import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import mongoose from 'mongoose';
import { AppError } from '../../../shared/http/coded';
import { methodologyFor } from '../domain/methodology';
import { resolveCity } from '../../../shared/places/places';
import { maxRadius, scaledRings } from '../domain/searchRings';
import { parseValuationRequest } from '../domain/valuationInput';
import { runValuation, type ValuationOutcome } from '../domain/valuationEngine';
import { findEvidence } from '../infrastructure/evidenceRepository';
import ValuationAlert from '../infrastructure/models/ValuationAlert';
import ValuationFeedback from '../infrastructure/models/ValuationFeedback';
import ValuationRunV2, { type IValuationRunV2 } from '../infrastructure/models/ValuationRunV2';
import { marketSettings } from './marketSettings';

export interface Requester {
  userId?: string;
  accessToken?: string;
  isAdmin?: boolean;
}

const MAX_QUERY_RADIUS_M = 40_000;
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

/** What the owner sees: the result without the internal audit trail. */
export function ownerView(run: IValuationRunV2 | (IValuationRunV2 & { toObject?: unknown })) {
  const o = run.outcome as ValuationOutcome;
  const { audit: _audit, ...outcome } = o;
  return {
    id: run._id.toString(),
    createdAt: run.createdAt,
    address: run.address,
    countryCode: run.countryCode,
    cityId: run.cityId,
    cityName: run.cityName,
    lat: run.lat,
    lng: run.lng,
    locationPrecision: run.locationPrecision,
    subjectType: run.subjectType,
    areaSqm: run.areaSqm,
    input: run.input,
    sellingIntent: run.sellingIntent,
    recalculatedFrom: run.recalculatedFrom?.toString(),
    ...outcome,
  };
}

async function valuate(body: unknown, requester: Requester, now: Date, recalculatedFrom?: mongoose.Types.ObjectId) {
  const parsed = parseValuationRequest(body, now);
  if (parsed.ok === false) throw AppError.badRequest('INVALID_INPUT', parsed.error, parsed.field);
  const { subject, cityName, address, sellingIntent, stored } = parsed.value;
  const settings = await marketSettings(subject.countryCode);
  if (!settings.flags.valuationV2) throw AppError.forbidden('FEATURE_DISABLED', 'The new valuation is not available in this market yet');

  const city = resolveCity(cityName, subject.countryCode);
  const methodology = methodologyFor(subject.type);
  // Selling intent is deliberately not part of the engine's input.
  const records = methodology.supported
    ? await findEvidence({
      countryCode: subject.countryCode, cityId: subject.cityId, cityName,
      lat: subject.lat, lng: subject.lng,
      radiusM: Math.min(MAX_QUERY_RADIUS_M, maxRadius(scaledRings(settings.engine.rings, city?.profile ?? null, methodology.radiusScale))),
      propertyTypes: methodology.comparableTypes,
    })
    : [];
  const outcome = runValuation(subject, records, settings.engine, { profile: city?.profile ?? null, now });

  const accessToken = requester.userId ? undefined : randomBytes(24).toString('base64url');
  const inputHash = createHash('sha256').update(JSON.stringify(stored)).digest('hex').slice(0, 24);
  const run = await ValuationRunV2.create({
    userId: requester.userId ? new mongoose.Types.ObjectId(requester.userId) : undefined,
    accessTokenHash: accessToken ? hashToken(accessToken) : undefined,
    input: stored,
    address,
    countryCode: subject.countryCode,
    cityId: subject.cityId,
    cityName,
    lat: subject.lat,
    lng: subject.lng,
    locationPrecision: subject.locationPrecision,
    subjectType: subject.type,
    areaSqm: subject.areaSqm,
    sellingIntent,
    outcome,
    status: outcome.status,
    estimateValue: outcome.estimate?.value ?? undefined,
    configHash: settings.configHash,
    inputHash,
    evidenceIds: outcome.audit.accepted.map((a) => a.id),
    recalculatedFrom,
  });
  return { valuation: ownerView(run), accessToken };
}

export const createValuation = (body: unknown, requester: Requester, now = new Date()) => valuate(body, requester, now);

/** Owner (account or token holder) or admin; anyone else gets "not found". */
export async function loadOwned(id: string, requester: Requester): Promise<IValuationRunV2> {
  if (!mongoose.isValidObjectId(id)) throw AppError.notFound('Valuation not found');
  const run = await ValuationRunV2.findOne({ _id: id, deletedAt: { $exists: false } }).select('+accessTokenHash');
  if (!run) throw AppError.notFound('Valuation not found');
  if (requester.isAdmin) return run;
  if (run.userId && requester.userId && run.userId.toString() === requester.userId) return run;
  if (!run.userId && run.accessTokenHash && requester.accessToken) {
    const a = Buffer.from(run.accessTokenHash);
    const b = Buffer.from(hashToken(requester.accessToken));
    if (a.length === b.length && timingSafeEqual(a, b)) return run;
  }
  throw AppError.notFound('Valuation not found');
}

/**
 * A valuation made before signing in belongs to its one-time token. When the
 * same person signs in and proves the token, the run moves to their account
 * and the token stops working.
 */
export async function loadOwnedClaiming(id: string, requester: Requester): Promise<IValuationRunV2> {
  const run = await loadOwned(id, requester);
  if (!run.userId && requester.userId) {
    run.userId = new mongoose.Types.ObjectId(requester.userId);
    run.accessTokenHash = undefined;
    await run.save();
  }
  return run;
}

export async function getValuation(id: string, requester: Requester) {
  return ownerView(await loadOwned(id, requester));
}

export async function recalculate(id: string, changes: unknown, requester: Requester, now = new Date()) {
  const previous = await loadOwned(id, requester);
  const merged = { ...previous.input, ...(changes as Record<string, unknown>) };
  // The original coordinates and address stay unless the owner sends new ones.
  const loc = { ...(previous.input.location as Record<string, unknown>), address: previous.address, lat: previous.lat, lng: previous.lng, ...((changes as Record<string, unknown>)?.location as Record<string, unknown> ?? {}) };
  return valuate({ ...merged, location: loc, sellingIntent: previous.sellingIntent }, { userId: previous.userId?.toString() ?? requester.userId }, now, previous._id);
}

export async function listHistory(userId: string, limit = 25) {
  const runs = await ValuationRunV2.find({ userId, deletedAt: { $exists: false } }).sort({ createdAt: -1 }).limit(Math.min(limit, 100));
  return runs.map(ownerView);
}

export async function submitFeedback(id: string, verdict: unknown, requester: Requester) {
  const run = await loadOwned(id, requester);
  if (!['too_low', 'about_right', 'too_high', 'unsure'].includes(String(verdict))) throw AppError.badRequest('INVALID_INPUT', 'Unknown answer', 'verdict');
  await ValuationFeedback.updateOne(
    { valuationId: run._id },
    { $set: { verdict, userId: requester.userId } },
    { upsert: true },
  );
}

export async function subscribeAlert(id: string, kind: unknown, requester: Requester) {
  if (!requester.userId) throw AppError.unauthorized('Sign in to receive notifications');
  const run = await loadOwned(id, requester);
  if (kind !== 'value_update' && kind !== 'agent_available') throw AppError.badRequest('INVALID_INPUT', 'Unknown notification', 'kind');
  await ValuationAlert.updateOne({ valuationId: run._id, userId: requester.userId, kind }, { $set: { active: true } }, { upsert: true });
}

/** User deletion: the record is kept for aggregate statistics only, without anything that locates or identifies it. */
export async function deleteValuation(id: string, requester: Requester) {
  const run = await loadOwned(id, requester);
  await ValuationRunV2.updateOne({ _id: run._id }, {
    $set: { deletedAt: new Date() },
    $unset: { address: '', lat: '', lng: '', userId: '', accessTokenHash: '', 'input.location.postalCode': '', 'input.location.neighbourhood': '' },
  });
  await ValuationAlert.deleteMany({ valuationId: run._id });
}
