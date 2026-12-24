/**
 * The professional's side of a referral: an anonymised preview until they
 * accept, then the contact details the seller allowed. Every change goes
 * through the lifecycle state machine and an optimistic status check, so two
 * clicks (or two tabs) never apply a step twice.
 */

import { createHash } from 'crypto';
import mongoose from 'mongoose';
import Agency from '../../../models/Agency';
import Agent from '../../../models/Agent';
import Property from '../../../models/Property';
import { AppError } from '../../../shared/http/coded';
import { decryptField } from '../../../infrastructure/security/fieldEncryption';
import { parseDecimalToMinor, percentToBasisPoints } from '../domain/money';
import type { CountryCode } from '../../../shared/places/places';
import { CONTACT_VISIBLE, allowedNext, transition, type ActorRole, type ReferralStatus, REFERRAL_STATUSES } from '../domain/referralLifecycle';
import { resolvePricing, snapshotOf, successFee, type CommissionBasis, type PricingRule, type PricingSnapshot } from '../domain/referralPricing';
import type { ValuationOutcome } from '../domain/valuationEngine';
import AgentReferral, { type IAgentReferral } from '../infrastructure/models/AgentReferral';
import ReferralParticipant from '../infrastructure/models/ReferralParticipant';
import ReferralPricingRule from '../infrastructure/models/ReferralPricingRuleModel';
import SellerRequest from '../infrastructure/models/SellerRequest';
import ValuationRunV2 from '../infrastructure/models/ValuationRunV2';
import { audit } from './audit';
import { marketSettings } from './marketSettings';
import { readContact } from './sellerRequestService';

const safeDecrypt = (v: string): string | undefined => { try { return decryptField(v); } catch { return undefined; } };

const isAdminUser = (role?: string) => role === 'admin' || role === 'super_admin';

async function agencyAdminOf(userId: string, agencyId?: mongoose.Types.ObjectId | null): Promise<boolean> {
  if (!agencyId) return false;
  return !!(await Agency.exists({ _id: agencyId, $or: [{ ownerId: userId }, { admins: userId }] }));
}

/** The caller's role on this referral, or null when they have none. Tenant isolation lives here. */
export async function roleOn(ref: IAgentReferral, user: { id: string; role?: string }): Promise<ActorRole | null> {
  if (isAdminUser(user.role)) return 'admin';
  if (ref.agentUserId.toString() === user.id) return 'agent';
  if (await agencyAdminOf(user.id, ref.agencyId)) return 'agency_admin';
  if (ref.sellerUserId.toString() === user.id) return 'seller';
  return null;
}

const FREE_SNAPSHOT = (at: Date, version: string, days: number): PricingSnapshot => ({
  ruleId: 'none', model: 'FREE', agreementVersion: version, fixedFeeMinor: 0, successRateBp: 0,
  successFeeCapMinor: null, taxRateBp: 0, currency: 'EUR', attributionDays: days, acceptedAt: at.toISOString(),
});

async function pricingFor(ref: IAgentReferral, country: CountryCode, subjectType: string, at: Date) {
  const settings = await marketSettings(country);
  // Until billing is approved for this market, every introduction is free.
  if (!settings.flags.referralBilling) return FREE_SNAPSHOT(at, settings.requiredAgreementVersion, settings.attributionDays);
  const rules = (await ReferralPricingRule.find({ enabled: true }).lean<(Omit<PricingRule, 'id'> & { _id: unknown })[]>()).map((r) => ({ ...r, id: String(r._id) }) as unknown as PricingRule);
  const rule = resolvePricing(rules, { countryCode: country, agencyId: ref.agencyId?.toString(), agentId: ref.agentId.toString(), propertyCategory: subjectType }, at);
  return rule ? snapshotOf(rule, at) : FREE_SNAPSHOT(at, settings.requiredAgreementVersion, settings.attributionDays);
}

/** What a professional may see, depending on the referral's state and the seller's consent. */
export async function referralView(ref: IAgentReferral, role: ActorRole) {
  const run = await ValuationRunV2.findById(ref.valuationId).lean();
  const request = await SellerRequest.findById(ref.sellerRequestId).select('+contactEnc +messageEnc').lean();
  const outcome = run?.outcome as ValuationOutcome | undefined;
  const contactAllowed = CONTACT_VISIBLE.has(ref.status) && request?.status === 'open';
  const base = {
    id: ref._id.toString(),
    status: ref.status,
    createdAt: ref.createdAt,
    expiresAt: ref.expiresAt,
    agentId: ref.agentId.toString(),
    agencyId: ref.agencyId?.toString(),
    nextActions: allowedNext(ref.status, role),
    preview: {
      cityName: run?.cityName,
      countryCode: run?.countryCode,
      // ~1 km: enough to judge the area, not to find the door.
      approxLat: run?.lat !== undefined ? Math.round(run.lat * 100) / 100 : undefined,
      approxLng: run?.lng !== undefined ? Math.round(run.lng * 100) / 100 : undefined,
      propertyType: run?.subjectType,
      approxAreaSqm: run ? Math.round(run.areaSqm / 5) * 5 : undefined,
      valuationRange: request?.consent?.shareProperty && outcome?.estimate ? { low: outcome.estimate.low, high: outcome.estimate.high } : null,
      evidenceQuality: outcome?.evidence.quality,
      timeframe: request?.timeframe,
      features: run ? { bedrooms: (run.input.details as Record<string, unknown>)?.bedrooms ?? null, condition: (run.input.details as Record<string, unknown>)?.condition ?? null, yearBuilt: (run.input.details as Record<string, unknown>)?.yearBuilt ?? null } : null,
    },
    terms: ref.pricing ?? null,
    attributionEndsAt: ref.attributionEndsAt,
    consultationAt: ref.consultationAt,
    sale: ref.sale ? { priceMinor: ref.sale.priceMinor, currency: ref.sale.currency, date: ref.sale.date, verified: !!ref.sale.verifiedAt } : null,
    commission: ref.commission ?? null,
    invoice: ref.invoice ?? null,
    disputes: ref.disputes.map((d) => ({ openedAt: d.openedAt, reason: d.reason, resolvedAt: d.resolvedAt, resolution: d.resolution })),
  };
  if (!contactAllowed || !request || role === 'seller') return { ...base, contact: null };
  const contact = readContact(request.contactEnc);
  return {
    ...base,
    contact: {
      ...contact,
      method: request.contactMethod, time: request.contactTime, language: request.preferredLanguage,
      message: request.messageEnc ? safeDecrypt(request.messageEnc) : undefined,
      exactAddress: request.consent?.shareExactAddress ? run?.address : undefined,
    },
  };
}

export async function listForAgent(userId: string) {
  const refs = await AgentReferral.find({ agentUserId: userId }).sort({ createdAt: -1 }).limit(200);
  return Promise.all(refs.map((r) => referralView(r, 'agent')));
}

export async function listForAgency(user: { id: string; role?: string }, agencyId: string) {
  if (!mongoose.isValidObjectId(agencyId)) throw AppError.notFound();
  if (!isAdminUser(user.role) && !(await agencyAdminOf(user.id, new mongoose.Types.ObjectId(agencyId)))) throw AppError.forbidden();
  const refs = await AgentReferral.find({ agencyId }).sort({ createdAt: -1 }).limit(500);
  return Promise.all(refs.map((r) => referralView(r, 'agency_admin')));
}

export async function getReferral(user: { id: string; role?: string }, id: string) {
  const ref = mongoose.isValidObjectId(id) ? await AgentReferral.findById(id) : null;
  if (!ref) throw AppError.notFound();
  const role = await roleOn(ref, user);
  if (!role) throw AppError.notFound();
  return referralView(ref, role);
}

type Obj = Record<string, unknown>;

/** Apply one lifecycle step with its side data. Idempotent per key. */
export async function applyTransition(user: { id: string; role?: string }, id: string, toRaw: unknown, idempotencyKey: unknown, payload: Obj, now = new Date()) {
  if (typeof toRaw !== 'string' || !(REFERRAL_STATUSES as readonly string[]).includes(toRaw)) throw AppError.badRequest('INVALID_INPUT', 'Unknown status', 'to');
  if (typeof idempotencyKey !== 'string' || idempotencyKey.length < 8 || idempotencyKey.length > 100) throw AppError.badRequest('INVALID_INPUT', 'Missing idempotency key');
  const to = toRaw as ReferralStatus;
  const ref = mongoose.isValidObjectId(id) ? await AgentReferral.findById(id) : null;
  if (!ref) throw AppError.notFound();
  const role = await roleOn(ref, user);
  if (!role) throw AppError.notFound();
  if (role === 'agent' || role === 'agency_admin') {
    if (ref.expiresAt < now && ref.status === 'SENT_TO_AGENT') throw AppError.conflict('EXPIRED', 'This request has expired');
  }

  const result = transition(ref.status, ref.history, to, { role, id: user.id }, idempotencyKey, now, typeof payload.note === 'string' ? payload.note.slice(0, 500) : undefined);
  if (result.ok === false) {
    const status = result.error === 'FORBIDDEN' ? 403 : 409;
    throw new AppError(status, result.error, `Cannot move from ${ref.status} to ${to}`);
  }
  if (!result.changed || !result.event) return referralView(ref, role);

  const run = await ValuationRunV2.findById(ref.valuationId).lean();
  if (!run) throw AppError.notFound();
  const country = run.countryCode as CountryCode;
  const settings = await marketSettings(country);
  const set: Obj = { status: to };
  const push: Obj = { history: result.event };

  switch (to) {
    case 'ACCEPTED': {
      const part = await ReferralParticipant.findOne({ agentId: ref.agentId });
      if (!part || part.status !== 'approved' || !part.acceptedAttributionTerms) throw AppError.forbidden('AGREEMENT_REQUIRED', 'Join the referral programme and accept its terms first');
      if (part.agreementVersion !== settings.requiredAgreementVersion) throw AppError.forbidden('AGREEMENT_OUTDATED', 'Please accept the current referral partner agreement');
      const pricing = await pricingFor(ref, country, run.subjectType, now);
      set.pricing = pricing;
      set.agreementVersion = pricing.agreementVersion;
      set.attributionEndsAt = new Date(now.getTime() + pricing.attributionDays * 86_400_000);
      break;
    }
    case 'CONTACTED': {
      const method = typeof payload.method === 'string' ? payload.method.slice(0, 20) : 'unspecified';
      push.contactLog = { at: now, method, byUserId: new mongoose.Types.ObjectId(user.id) };
      break;
    }
    case 'CONSULTATION_SCHEDULED': {
      const at = new Date(String(payload.consultationAt));
      if (Number.isNaN(at.getTime())) throw AppError.badRequest('INVALID_INPUT', 'Choose a date and time', 'consultationAt');
      set.consultationAt = at;
      break;
    }
    case 'PROPERTY_LISTED': {
      const listingId = String(payload.listingId ?? '');
      if (!mongoose.isValidObjectId(listingId)) throw AppError.badRequest('INVALID_INPUT', 'Choose the listing', 'listingId');
      const owns = await Property.exists({ _id: listingId, sellerId: ref.agentUserId });
      if (!owns) throw AppError.badRequest('INVALID_INPUT', 'That listing is not yours', 'listingId');
      set.listingId = new mongoose.Types.ObjectId(listingId);
      break;
    }
    case 'SOLD_REPORTED': {
      const date = new Date(String(payload.saleDate));
      if (Number.isNaN(date.getTime()) || date > now) throw AppError.badRequest('INVALID_INPUT', 'Enter the sale date', 'saleDate');
      if (!ref.attributionEndsAt || date > ref.attributionEndsAt) throw AppError.badRequest('OUTSIDE_ATTRIBUTION', 'The sale is outside the attribution period', 'saleDate');
      let priceMinor: number;
      try { priceMinor = parseDecimalToMinor(String(payload.salePrice)); } catch { throw AppError.badRequest('INVALID_INPUT', 'Enter the sale price', 'salePrice'); }
      if (priceMinor <= 0) throw AppError.badRequest('INVALID_INPUT', 'Enter the sale price', 'salePrice');
      // One physical sale = one key, whichever of the seller's referrals reports it.
      const transactionKey = createHash('sha256').update(`${ref.valuationId.toString()}:${date.toISOString().slice(0, 10)}`).digest('hex').slice(0, 32);
      set.sale = { priceMinor, currency: 'EUR', date, reportedAt: now, transactionKey };
      break;
    }
    case 'SALE_VERIFIED': {
      if (!ref.sale) throw AppError.conflict('NO_SALE', 'No sale reported');
      set.sale = { ...ref.sale, verifiedAt: now, verifiedBy: new mongoose.Types.ObjectId(user.id) };
      break;
    }
    case 'COMMISSION_CONFIRMED': {
      if (!ref.sale?.verifiedAt || !ref.pricing) throw AppError.conflict('SALE_NOT_VERIFIED', 'Verify the sale first');
      let basis: CommissionBasis;
      try {
        if (payload.kind === 'fixed') basis = { kind: 'fixed', amountMinor: parseDecimalToMinor(String(payload.amount)) };
        else if (payload.kind === 'split') basis = { kind: 'split', totalCommissionMinor: parseDecimalToMinor(String(payload.totalCommission)), agentShareBp: percentToBasisPoints(String(payload.agentSharePercent)) };
        else basis = { kind: 'rate', salePriceMinor: ref.sale.priceMinor, rateBp: percentToBasisPoints(String(payload.ratePercent)) };
      } catch { throw AppError.badRequest('INVALID_INPUT', 'Enter the commission', 'commission'); }
      const fee = successFee(ref.pricing, basis);
      set.commission = { basis, ...fee, confirmedAt: now };
      break;
    }
    case 'INVOICE_CREATED': {
      if (!settings.flags.referralBilling) throw AppError.forbidden('BILLING_DISABLED', 'Billing is not enabled for this market');
      if (!ref.commission || !ref.sale) throw AppError.conflict('NO_COMMISSION', 'Confirm the commission first');
      const already = await AgentReferral.exists({ 'sale.transactionKey': ref.sale.transactionKey, 'invoice.billingIdempotencyKey': { $exists: true }, _id: { $ne: ref._id } });
      if (already) throw AppError.conflict('ALREADY_INVOICED', 'This sale is already invoiced on another referral');
      set.invoice = { reference: `BE-REF-${ref._id.toString().slice(-8).toUpperCase()}`, createdAt: now, billingIdempotencyKey: `invoice:${ref._id}`, simulated: true };
      set.payment = { status: 'unpaid', providerEventIds: [], refundedMinor: 0 };
      break;
    }
    case 'PAID': {
      if (!settings.flags.referralBilling) throw AppError.forbidden('BILLING_DISABLED', 'Billing is not enabled for this market');
      const eventId = String(payload.paymentEventId ?? idempotencyKey);
      set.payment = { ...(ref.payment ?? { refundedMinor: 0, providerEventIds: [] }), status: 'paid', paidAt: now, providerEventIds: [...(ref.payment?.providerEventIds ?? []), eventId] };
      break;
    }
    case 'REFUNDED': {
      let refundedMinor = ref.commission?.totalMinor ?? 0;
      if (payload.amount !== undefined) { try { refundedMinor = parseDecimalToMinor(String(payload.amount)); } catch { throw AppError.badRequest('INVALID_INPUT', 'Enter the refund', 'amount'); } }
      set.payment = { ...(ref.payment ?? { providerEventIds: [] }), status: 'refunded', refundedMinor };
      break;
    }
    case 'DISPUTED': {
      const reason = typeof payload.reason === 'string' ? payload.reason.slice(0, 1000) : '';
      if (!reason) throw AppError.badRequest('INVALID_INPUT', 'Describe the dispute', 'reason');
      push.disputes = { openedAt: now, byUserId: new mongoose.Types.ObjectId(user.id), reason };
      break;
    }
    default:
      break;
  }
  // Resolving a dispute closes it.
  if (ref.status === 'DISPUTED') {
    const open = ref.disputes.findIndex((d) => !d.resolvedAt);
    if (open >= 0) {
      set[`disputes.${open}.resolvedAt`] = now;
      set[`disputes.${open}.resolution`] = to;
    }
  }

  const updated = await AgentReferral.findOneAndUpdate(
    { _id: ref._id, status: ref.status, 'history.idempotencyKey': { $ne: idempotencyKey } },
    { $set: set, $push: push },
    { new: true },
  );
  if (!updated) {
    const fresh = await AgentReferral.findById(ref._id);
    if (fresh?.history.some((e) => e.idempotencyKey === idempotencyKey)) return referralView(fresh, role);
    throw AppError.conflict('CONFLICT', 'This referral changed meanwhile; reload and try again');
  }
  await audit('referral', ref._id.toString(), `status:${ref.status}->${to}`, { userId: user.id, role }, { idempotencyKey });
  return referralView(updated, role);
}

/** Agency admins pass a not-yet-accepted referral to one of their own approved agents. */
export async function assignReferral(user: { id: string; role?: string }, id: string, agentId: unknown) {
  const ref = mongoose.isValidObjectId(id) ? await AgentReferral.findById(id) : null;
  if (!ref) throw AppError.notFound();
  const role = await roleOn(ref, user);
  if (role !== 'agency_admin' && role !== 'admin') throw AppError.forbidden();
  if (ref.status !== 'SENT_TO_AGENT') throw AppError.conflict('NOT_ASSIGNABLE', 'Only new requests can be reassigned');
  if (typeof agentId !== 'string' || !mongoose.isValidObjectId(agentId)) throw AppError.badRequest('INVALID_INPUT', 'Choose an agent', 'agentId');
  const agent = await Agent.findOne({ _id: agentId, agencyId: ref.agencyId }).select('userId');
  if (!agent) throw AppError.badRequest('INVALID_INPUT', 'That agent is not in this agency', 'agentId');
  const part = await ReferralParticipant.findOne({ agentId, status: 'approved' });
  if (!part) throw AppError.badRequest('INVALID_INPUT', 'That agent has not joined the referral programme', 'agentId');
  const clash = await AgentReferral.exists({ sellerRequestId: ref.sellerRequestId, agentId });
  if (clash) throw AppError.conflict('ALREADY_ASSIGNED', 'That agent already has this request');
  await AgentReferral.updateOne({ _id: ref._id, status: 'SENT_TO_AGENT' }, { $set: { agentId: agent._id, agentUserId: agent.userId, assignedByUserId: user.id } });
  await audit('referral', ref._id.toString(), 'assigned', { userId: user.id, role }, { toAgentId: agentId });
}

/** "This seller was already my client": recorded for an administrator to decide. */
export async function claimPreExistingClient(user: { id: string; role?: string }, id: string, note: unknown) {
  const ref = mongoose.isValidObjectId(id) ? await AgentReferral.findById(id) : null;
  if (!ref) throw AppError.notFound();
  const role = await roleOn(ref, user);
  if (role !== 'agent' && role !== 'agency_admin') throw AppError.forbidden();
  if (typeof note !== 'string' || note.trim().length < 10) throw AppError.badRequest('INVALID_INPUT', 'Explain the existing relationship', 'note');
  await AgentReferral.updateOne({ _id: ref._id }, { $set: { preExistingClientClaim: { claimedAt: new Date(), note: note.slice(0, 1000) } } });
  await audit('referral', ref._id.toString(), 'pre_existing_claim', { userId: user.id, role });
}

/**
 * Prefill for a listing draft. Returned to the editor, never saved or
 * published here; the exact address only with the seller's permission.
 */
export async function listingDraft(user: { id: string; role?: string }, id: string) {
  const ref = mongoose.isValidObjectId(id) ? await AgentReferral.findById(id) : null;
  if (!ref) throw AppError.notFound();
  const role = await roleOn(ref, user);
  if (role !== 'agent') throw AppError.forbidden();
  if (!CONTACT_VISIBLE.has(ref.status)) throw AppError.forbidden('NOT_ACCEPTED', 'Accept the request first');
  const request = await SellerRequest.findById(ref.sellerRequestId).lean();
  if (!request || request.status !== 'open' || !request.consent?.shareProperty) throw AppError.forbidden('NO_CONSENT', 'The owner has not authorised this');
  const run = await ValuationRunV2.findById(ref.valuationId).lean();
  if (!run) throw AppError.notFound();
  const d = run.input.details as Record<string, unknown>;
  return {
    propertyType: run.subjectType, city: run.cityName, countryCode: run.countryCode,
    address: request.consent.shareExactAddress ? run.address : undefined,
    lat: request.consent.shareExactAddress ? run.lat : undefined,
    lng: request.consent.shareExactAddress ? run.lng : undefined,
    areaSqm: run.areaSqm, bedrooms: d.bedrooms, bathrooms: d.bathrooms, floor: d.floor, totalFloors: d.totalFloors,
    yearBuilt: d.yearBuilt, condition: d.condition, hasElevator: d.hasElevator, hasParking: d.hasParking,
    publish: false,
  };
}
