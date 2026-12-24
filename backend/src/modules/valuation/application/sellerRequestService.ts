/**
 * Seller consultation requests. Nothing is shared when a valuation completes:
 * a request exists only when a signed-in owner with a verified email picks
 * professionals and ticks the sharing permissions themselves.
 */

import { createHash } from 'crypto';
import mongoose from 'mongoose';
import { User } from '../../users/models';
import { Agent } from '../../agencies/models';
import { AppError } from '../../../shared/http/coded';
import { decryptField, encryptField } from '../../../infrastructure/security/fieldEncryption';
import { CONTACT_METHODS, CONTACT_TIMES, SELLING_TIMEFRAMES, validateConsent } from '../domain/consent';
import { transition, type ReferralStatus, type StatusEvent } from '../domain/referralLifecycle';
import type { CountryCode } from '../../../shared/places/places';
import AgentReferral from '../infrastructure/models/AgentReferral';
import SellerRequest from '../infrastructure/models/SellerRequest';
import { audit } from './audit';
import { recommendForValuation } from './agentMatchingService';
import { marketSettings } from './marketSettings';
import { loadOwnedClaiming } from './valuationService';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9 ()-]{6,20}$/;
const MAX_OPEN_PER_DAY = 5;

type Obj = Record<string, unknown>;
const str = (o: Obj, k: string, max: number, required = true): string | undefined => {
  const v = o[k];
  if (v === undefined || v === null || v === '') {
    if (required) throw AppError.badRequest('INVALID_INPUT', `${k} is required`, k);
    return undefined;
  }
  if (typeof v !== 'string' || v.trim().length > max) throw AppError.badRequest('INVALID_INPUT', `${k} is invalid`, k);
  return v.replace(/[<>]/g, '').trim();
};
const pick = <T extends string>(o: Obj, k: string, allowed: readonly T[]): T => {
  const v = o[k];
  if (typeof v !== 'string' || !(allowed as readonly string[]).includes(v)) throw AppError.badRequest('INVALID_INPUT', `${k} is invalid`, k);
  return v as T;
};

export async function createSellerRequest(valuationId: string, userId: string, body: unknown, idempotencyKey: string | undefined, now = new Date(), accessToken?: string) {
  const b = (body && typeof body === 'object' ? body : {}) as Obj;
  if (b.website) throw AppError.badRequest('INVALID_INPUT', 'Request rejected'); // honeypot field, never shown to people
  if (!idempotencyKey || idempotencyKey.length > 100) throw AppError.badRequest('INVALID_INPUT', 'Missing idempotency key');

  const run = await loadOwnedClaiming(valuationId, { userId, accessToken });
  const settings = await marketSettings(run.countryCode as CountryCode);
  if (!settings.flags.sellerReferrals) throw AppError.forbidden('FEATURE_DISABLED', 'Consultation requests are not available in this market yet');

  const existing = await SellerRequest.findOne({ sellerUserId: userId, idempotencyKey });
  if (existing) return { id: existing._id.toString(), duplicate: true };

  const user = await User.findById(userId).select('isEmailVerified email');
  if (!user) throw AppError.unauthorized();
  if (!user.isEmailVerified) throw AppError.forbidden('EMAIL_NOT_VERIFIED', 'Please verify your email address first');

  const consent = validateConsent(b.consent as never ?? {}, now);
  if (consent.ok === false) throw AppError.badRequest('CONSENT_REQUIRED', consent.error, consent.field);

  const fullName = str(b, 'fullName', 120)!;
  const email = str(b, 'email', 200)!;
  if (!EMAIL.test(email)) throw AppError.badRequest('INVALID_INPUT', 'Enter a valid email address', 'email');
  const phone = str(b, 'phone', 30, false);
  if (phone && !PHONE.test(phone)) throw AppError.badRequest('INVALID_INPUT', 'Enter a valid phone number', 'phone');
  const contactMethod = pick(b, 'contactMethod', CONTACT_METHODS);
  if (contactMethod !== 'email' && !phone) throw AppError.badRequest('INVALID_INPUT', 'A phone number is needed for this contact method', 'phone');
  const contactTime = pick(b, 'contactTime', CONTACT_TIMES);
  const preferredLanguage = str(b, 'preferredLanguage', 5)!;
  const timeframe = pick(b, 'timeframe', SELLING_TIMEFRAMES);
  const message = str(b, 'message', 1000, false);

  const selected = Array.isArray(b.agentIds) ? [...new Set(b.agentIds.map(String))] : [];
  if (selected.length < 1 || selected.length > 3) throw AppError.badRequest('INVALID_INPUT', 'Choose one to three professionals', 'agentIds');
  // Only professionals the matching itself offered, and who accept consultations.
  const { recommendations } = await recommendForValuation(valuationId, { userId }, preferredLanguage, now);
  const allowed = new Set(recommendations.filter((r) => r.consultationAvailable).map((r) => r.agentId));
  if (!selected.every((id) => allowed.has(id))) throw AppError.badRequest('INVALID_INPUT', 'One of the chosen professionals is no longer available', 'agentIds');

  const dedupeHash = createHash('sha256').update(`${userId}:${valuationId}:${[...selected].sort().join(',')}`).digest('hex');
  if (await SellerRequest.exists({ dedupeHash, status: 'open' })) throw AppError.conflict('DUPLICATE_REQUEST', 'You already sent this request');
  const recent = await SellerRequest.countDocuments({ sellerUserId: userId, createdAt: { $gte: new Date(now.getTime() - 86_400_000) } });
  if (recent >= MAX_OPEN_PER_DAY) throw AppError.tooMany('Too many requests today. Please try again tomorrow.');

  const agents = await Agent.find({ _id: { $in: selected } }).select('userId agencyId').lean<{ _id: mongoose.Types.ObjectId; userId: mongoose.Types.ObjectId; agencyId?: mongoose.Types.ObjectId }[]>();
  const request = await SellerRequest.create({
    valuationId: run._id,
    sellerUserId: userId,
    contactEnc: encryptField(JSON.stringify({ fullName, email, phone })),
    contactMethod, contactTime, preferredLanguage, timeframe,
    messageEnc: message ? encryptField(message) : undefined,
    selectedAgentIds: agents.map((a) => a._id),
    consent: consent.value,
    emailVerified: true,
    phoneVerified: false,
    dedupeHash,
    idempotencyKey,
  });

  const system = { role: 'system' as const, id: 'system' };
  for (const a of agents) {
    const history: StatusEvent[] = [];
    let status: ReferralStatus = 'CREATED';
    for (const to of ['MATCHED', 'SENT_TO_AGENT'] as ReferralStatus[]) {
      const r = transition(status, history, to, system, `${request._id}:${a._id}:${to}`, now);
      if (r.ok && r.event) { history.push(r.event); status = to; }
    }
    await AgentReferral.create({
      sellerRequestId: request._id, valuationId: run._id, sellerUserId: userId,
      agentId: a._id, agentUserId: a.userId, agencyId: a.agencyId,
      status, history, expiresAt: new Date(now.getTime() + settings.referralExpiryHours * 3_600_000),
    });
  }
  await audit('seller_request', request._id.toString(), 'created', { userId, role: 'seller' }, { agents: agents.length, consentVersion: consent.value.version });
  return { id: request._id.toString(), duplicate: false };
}

export async function listMySellerRequests(userId: string) {
  const requests = await SellerRequest.find({ sellerUserId: userId }).sort({ createdAt: -1 }).limit(50).lean();
  const referrals = await AgentReferral.find({ sellerRequestId: { $in: requests.map((r) => r._id) } }).select('sellerRequestId agentId status').lean();
  return requests.map((r) => ({
    id: r._id.toString(), valuationId: r.valuationId.toString(), status: r.status, timeframe: r.timeframe, createdAt: r.createdAt,
    consent: r.consent,
    referrals: referrals.filter((f) => f.sellerRequestId.toString() === r._id.toString()).map((f) => ({ agentId: f.agentId.toString(), status: f.status })),
  }));
}

/** Withdraw: cancel every referral that can still be cancelled and forget the contact details. */
export async function withdrawSellerRequest(requestId: string, userId: string, now = new Date()) {
  if (!mongoose.isValidObjectId(requestId)) throw AppError.notFound();
  const request = await SellerRequest.findOne({ _id: requestId, sellerUserId: userId });
  if (!request) throw AppError.notFound();
  if (request.status === 'withdrawn') return;
  const referrals = await AgentReferral.find({ sellerRequestId: request._id });
  for (const ref of referrals) {
    const r = transition(ref.status, ref.history, 'CANCELLED', { role: 'seller', id: userId }, `withdraw:${request._id}:${ref._id}`, now);
    if (r.ok && r.event) {
      await AgentReferral.updateOne({ _id: ref._id, status: ref.status }, { $set: { status: 'CANCELLED' }, $push: { history: r.event } });
    }
  }
  request.status = 'withdrawn';
  request.withdrawnAt = now;
  request.contactEnc = encryptField(JSON.stringify({ withdrawn: true }));
  request.messageEnc = undefined;
  await request.save();
  await audit('seller_request', request._id.toString(), 'withdrawn', { userId, role: 'seller' });
}

export function readContact(enc: string): { fullName?: string; email?: string; phone?: string } {
  try { return JSON.parse(decryptField(enc)); } catch { return {}; }
}
