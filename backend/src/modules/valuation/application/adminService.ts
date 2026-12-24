/**
 * "Valuation & Referral Intelligence": analytics and controls for
 * administrators. Collected revenue (paid invoices) and projected revenue
 * (confirmed but unpaid fees) are always reported separately.
 */

import mongoose from 'mongoose';
import { AppError } from '../../../shared/http/coded';
import { COUNTRY_CODES, resolveCountryCode } from '../../../shared/places/places';
import { PRICING_MODELS } from '../domain/referralPricing';
import AgentReferral from '../infrastructure/models/AgentReferral';
import MarketTransaction from '../infrastructure/models/MarketTransaction';
import ReferralAuditLog from '../infrastructure/models/ReferralAuditLog';
import ReferralParticipant from '../infrastructure/models/ReferralParticipant';
import ReferralPricingRule from '../infrastructure/models/ReferralPricingRuleModel';
import SellerRequest from '../infrastructure/models/SellerRequest';
import ValuationFeedback from '../infrastructure/models/ValuationFeedback';
import ValuationMarketConfig from '../infrastructure/models/ValuationMarketConfig';
import ValuationRunV2 from '../infrastructure/models/ValuationRunV2';
import { audit } from './audit';
import { latestBacktest } from './backtestService';
import { resolveMarketFlags } from '../domain/featureFlags';

export async function valuationAnalytics() {
  const [totals, byCountry, byCity, byType, byStatus, byQuality, insufficient, feedback, coverage, backtest] = await Promise.all([
    ValuationRunV2.aggregate([{ $group: { _id: null, total: { $sum: 1 }, users: { $addToSet: '$userId' }, avgComparables: { $avg: '$outcome.evidence.independentCount' } } }]),
    ValuationRunV2.aggregate([{ $group: { _id: '$countryCode', n: { $sum: 1 } } }, { $sort: { n: -1 } }]),
    ValuationRunV2.aggregate([{ $group: { _id: { c: '$countryCode', city: '$cityName' }, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 25 }]),
    ValuationRunV2.aggregate([{ $group: { _id: '$subjectType', n: { $sum: 1 } } }]),
    ValuationRunV2.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    ValuationRunV2.aggregate([{ $group: { _id: '$outcome.evidence.quality', n: { $sum: 1 } } }]),
    ValuationRunV2.aggregate([
      { $match: { status: 'INSUFFICIENT_DATA' } },
      { $group: { _id: { c: '$countryCode', city: '$cityName' }, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 25 },
    ]),
    ValuationFeedback.aggregate([{ $group: { _id: '$verdict', n: { $sum: 1 } } }]),
    // City-level only: no coordinates leave the database for this map.
    ValuationRunV2.aggregate([
      { $match: { cityId: { $exists: true } } },
      { $group: { _id: '$cityId', n: { $sum: 1 }, estimated: { $sum: { $cond: [{ $in: ['$status', ['TRANSACTION_BASED_ESTIMATE', 'ASKING_PRICE_ESTIMATE']] }, 1, 0] } } } },
    ]),
    latestBacktest(),
  ]);
  const t = totals[0];
  return {
    totalValuations: t?.total ?? 0,
    uniqueSignedInUsers: t ? t.users.filter(Boolean).length : 0,
    averageIndependentComparables: t?.avgComparables ? Math.round(t.avgComparables * 10) / 10 : null,
    byCountry, byCity, byType, byStatus, byQuality, insufficientLocations: insufficient, feedback, coverage,
    accuracy: backtest
      ? { verified: backtest.verified, ranAt: backtest.ranAt, sampleSize: backtest.sampleSize, note: backtest.note, overall: backtest.overall, benchmark: backtest.benchmark, breakdowns: backtest.breakdowns }
      : { verified: false, note: 'No backtest has been run. Transaction accuracy is unverified.' },
  };
}

const reached = (status: string) => ({ $sum: { $cond: [{ $in: [status, '$history.to'] }, 1, 0] } });

export async function referralAnalytics() {
  const [requests, funnel, collected, projected, byCountry, byAgency, disputes] = await Promise.all([
    SellerRequest.countDocuments(),
    AgentReferral.aggregate([{ $group: {
      _id: null, total: { $sum: 1 },
      sent: reached('SENT_TO_AGENT'), accepted: reached('ACCEPTED'), contacted: reached('CONTACTED'),
      consultation: reached('CONSULTATION_COMPLETED'), listed: reached('PROPERTY_LISTED'),
      sold: reached('SALE_VERIFIED'), paid: reached('PAID'), refunded: reached('REFUNDED'), lost: reached('LOST'),
    } }]),
    AgentReferral.aggregate([{ $match: { 'payment.status': 'paid' } }, { $group: { _id: '$commission.currency', minor: { $sum: '$commission.totalMinor' }, n: { $sum: 1 } } }]),
    AgentReferral.aggregate([{ $match: { 'commission.totalMinor': { $gt: 0 }, 'payment.status': { $ne: 'paid' } } }, { $group: { _id: '$commission.currency', minor: { $sum: '$commission.totalMinor' }, n: { $sum: 1 } } }]),
    AgentReferral.aggregate([
      { $match: { 'payment.status': 'paid' } },
      { $lookup: { from: 'valuation_v2_runs', localField: 'valuationId', foreignField: '_id', as: 'v' } },
      { $group: { _id: { $first: '$v.countryCode' }, minor: { $sum: '$commission.totalMinor' } } },
    ]),
    AgentReferral.aggregate([{ $match: { 'payment.status': 'paid' } }, { $group: { _id: '$agencyId', minor: { $sum: '$commission.totalMinor' } } }, { $sort: { minor: -1 } }, { $limit: 20 }]),
    AgentReferral.countDocuments({ status: 'DISPUTED' }),
  ]);
  const f = funnel[0] ?? { total: 0, sent: 0, accepted: 0, contacted: 0, consultation: 0, listed: 0, sold: 0, paid: 0, refunded: 0, lost: 0 };
  const rate = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 1000 : null);
  return {
    consultationRequests: requests,
    referrals: f.total,
    funnel: f,
    rates: {
      acceptance: rate(f.accepted, f.sent), contact: rate(f.contacted, f.accepted), consultation: rate(f.consultation, f.contacted),
      listingAcquisition: rate(f.listed, f.accepted), conversion: rate(f.sold, f.sent),
    },
    revenue: {
      collected, projectedUnpaid: projected,
      averageCollectedMinor: collected.length && collected[0].n ? Math.round(collected[0].minor / collected[0].n) : null,
      byCountry, byAgency,
      note: 'Collected = paid invoices. Projected = confirmed fees not yet paid. They are never summed.',
    },
    openDisputes: disputes,
  };
}

export async function listMarketConfigs() {
  const stored = await ValuationMarketConfig.find().lean();
  return COUNTRY_CODES.map((code) => {
    const s = stored.find((c) => c.countryCode === code);
    return { countryCode: code, stored: s ?? null, effective: resolveMarketFlags(process.env, s ?? undefined, code) };
  });
}

type Obj = Record<string, unknown>;
const boolOr = (v: unknown, d?: boolean) => (typeof v === 'boolean' ? v : d);

export async function updateMarketConfig(adminId: string, country: string, body: Obj) {
  const code = resolveCountryCode(country);
  if (!code) throw AppError.notFound('Unknown market');
  const t = (body.thresholds ?? {}) as Obj;
  const thresholds: Obj = {};
  for (const [k, [min, max]] of Object.entries({ minForRange: [2, 20], minForEstimate: [3, 50], strongEvidence: [5, 200], minQualityForEstimate: [0, 100], maxDispersion: [0.05, 3] }) as [string, [number, number]][]) {
    if (t[k] === undefined) continue;
    const n = Number(t[k]);
    if (!Number.isFinite(n) || n < min || n > max) throw AppError.badRequest('INVALID_INPUT', `${k} must be between ${min} and ${max}`, k);
    thresholds[k] = n;
  }
  if (thresholds.minForRange !== undefined && thresholds.minForEstimate !== undefined && (thresholds.minForRange as number) > (thresholds.minForEstimate as number)) {
    throw AppError.badRequest('INVALID_INPUT', 'The range threshold cannot exceed the estimate threshold', 'minForRange');
  }
  const billingApproved = boolOr(body.referralBillingApproved);
  if (billingApproved && (!body.legalApprovalRef || !body.operatingEntity)) {
    throw AppError.badRequest('LEGAL_APPROVAL_REQUIRED', 'Billing needs a legal approval reference and an operating entity', 'legalApprovalRef');
  }
  const set: Obj = { updatedBy: adminId };
  for (const k of ['valuationV2Enabled', 'agentMatchingEnabled', 'sellerReferralsEnabled', 'referralBillingApproved']) if (typeof body[k] === 'boolean') set[k] = body[k];
  for (const k of ['legalApprovalRef', 'operatingEntity', 'requiredAgreementVersion']) if (typeof body[k] === 'string') set[k] = (body[k] as string).slice(0, 200);
  for (const [k, min, max] of [['attributionDays', 1, 730], ['referralExpiryHours', 1, 720]] as [string, number, number][]) {
    if (body[k] === undefined) continue;
    const n = Number(body[k]);
    if (!Number.isInteger(n) || n < min || n > max) throw AppError.badRequest('INVALID_INPUT', `${k} must be ${min}–${max}`, k);
    set[k] = n;
  }
  if (Object.keys(thresholds).length) set.thresholds = thresholds;
  const doc = await ValuationMarketConfig.findOneAndUpdate({ countryCode: code }, { $set: set }, { upsert: true, new: true });
  await audit('market_config', code, 'updated', { userId: adminId, role: 'admin' }, { fields: Object.keys(set) });
  return doc;
}

export const listPricingRules = () => ReferralPricingRule.find().sort({ createdAt: -1 }).lean();

export async function savePricingRule(adminId: string, id: string | undefined, body: Obj) {
  if (!PRICING_MODELS.includes(body.model as (typeof PRICING_MODELS)[number])) throw AppError.badRequest('INVALID_INPUT', 'Choose a pricing model', 'model');
  if (typeof body.agreementVersion !== 'string' || !body.agreementVersion) throw AppError.badRequest('INVALID_INPUT', 'Agreement version is required', 'agreementVersion');
  for (const k of ['fixedFeeMinor', 'successRateBp', 'successFeeCapMinor', 'taxRateBp']) {
    if (body[k] !== undefined && body[k] !== null && !Number.isSafeInteger(body[k])) throw AppError.badRequest('INVALID_INPUT', `${k} must be a whole number`, k);
  }
  const fields = ['model', 'countryCode', 'agencyId', 'agentId', 'plan', 'propertyCategory', 'campaign', 'agreementVersion', 'fixedFeeMinor', 'successRateBp', 'successFeeCapMinor', 'taxRateBp', 'currency', 'attributionDays', 'enabled', 'validFrom', 'validTo'];
  const data = Object.fromEntries(fields.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
  if (!data.validFrom) data.validFrom = new Date().toISOString().slice(0, 10);
  // Rules are versioned by replacement: an edit disables the old rule and adds a new one,
  // so the history of terms stays readable. Accepted referrals hold their own snapshot anyway.
  if (id) {
    if (!mongoose.isValidObjectId(id)) throw AppError.notFound();
    await ReferralPricingRule.updateOne({ _id: id }, { $set: { enabled: false, validTo: new Date().toISOString().slice(0, 10) } });
  }
  const doc = await ReferralPricingRule.create(data);
  await audit('pricing', doc._id.toString(), id ? `replaced:${id}` : 'created', { userId: adminId, role: 'admin' }, { model: data.model });
  return doc;
}

export const listParticipants = (status?: string) =>
  ReferralParticipant.find(status ? { status } : {}).sort({ createdAt: -1 }).limit(500).populate('agentId', 'agencyName licenseVerified').populate('userId', 'name').lean();

export const listTransactions = (status = 'pending') =>
  MarketTransaction.find({ status }).sort({ createdAt: -1 }).limit(200).select('+evidenceDocumentRef').populate('contributorUserId', 'name').lean();

export const listDisputes = () =>
  AgentReferral.find({ status: { $in: ['DISPUTED', 'SOLD_REPORTED', 'SALE_VERIFIED', 'COMMISSION_CONFIRMED'] } })
    .sort({ updatedAt: -1 }).limit(200).select('status agentId agencyId sale commission disputes preExistingClientClaim updatedAt').lean();

export const listAuditLog = (entityId?: string) =>
  ReferralAuditLog.find(entityId ? { entityId } : {}).sort({ createdAt: -1 }).limit(300).lean();

export async function valuationAudit(id: string) {
  if (!mongoose.isValidObjectId(id)) throw AppError.notFound();
  const run = await ValuationRunV2.findById(id).select('status outcome.audit outcome.modelVersion configHash inputHash evidenceIds createdAt').lean();
  if (!run) throw AppError.notFound();
  return run;
}
