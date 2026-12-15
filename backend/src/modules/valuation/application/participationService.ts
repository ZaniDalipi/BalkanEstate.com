/** Voluntary referral-programme enrolment. Never automatic, never part of a subscription. */

import mongoose from 'mongoose';
import Agent from '../../../models/Agent';
import { AppError } from '../../../shared/http';
import ReferralParticipant from '../infrastructure/models/ReferralParticipant';
import { audit } from './audit';
import { DEFAULT_AGREEMENT_VERSION } from './marketSettings';

export async function myParticipation(userId: string) {
  const agent = await Agent.findOne({ userId }).select('_id');
  if (!agent) return { eligible: false, participation: null, currentAgreementVersion: DEFAULT_AGREEMENT_VERSION };
  const p = await ReferralParticipant.findOne({ agentId: agent._id }).lean();
  return { eligible: true, participation: p, currentAgreementVersion: DEFAULT_AGREEMENT_VERSION };
}

export async function joinProgramme(userId: string, body: { agreementVersion?: unknown; acceptAttributionTerms?: unknown; capacity?: unknown }) {
  const agent = await Agent.findOne({ userId }).select('_id agencyId licenseVerified licenseCountry');
  if (!agent) throw AppError.forbidden('NOT_AN_AGENT', 'Only agents can join');
  if (!agent.licenseVerified) throw AppError.forbidden('LICENSE_UNVERIFIED', 'Your licence must be verified first');
  if (body.agreementVersion !== DEFAULT_AGREEMENT_VERSION) throw AppError.badRequest('AGREEMENT_OUTDATED', 'Please read the current agreement', 'agreementVersion');
  if (body.acceptAttributionTerms !== true) throw AppError.badRequest('CONSENT_REQUIRED', 'Accept the attribution terms to join', 'acceptAttributionTerms');
  const capacity = Number.isInteger(body.capacity) && (body.capacity as number) > 0 && (body.capacity as number) <= 200 ? (body.capacity as number) : 10;
  const existing = await ReferralParticipant.findOne({ agentId: agent._id });
  if (existing?.status === 'suspended') throw AppError.forbidden('SUSPENDED', 'Your participation is suspended');
  const doc = await ReferralParticipant.findOneAndUpdate(
    { agentId: agent._id },
    {
      $set: { userId, agencyId: agent.agencyId, agreementVersion: DEFAULT_AGREEMENT_VERSION, acceptedAt: new Date(), acceptedAttributionTerms: true, capacity },
      // Re-joining after opting out goes back to review; an approved member keeps approval on a re-sign.
      ...(existing?.status === 'approved' ? {} : { $setOnInsert: {} }),
      ...(existing && existing.status !== 'approved' ? { $set: { status: 'pending', userId, agencyId: agent.agencyId, agreementVersion: DEFAULT_AGREEMENT_VERSION, acceptedAt: new Date(), acceptedAttributionTerms: true, capacity } } : {}),
    },
    { upsert: true, new: true },
  );
  await audit('participant', doc._id.toString(), 'joined', { userId, role: 'agent' }, { agreementVersion: DEFAULT_AGREEMENT_VERSION });
  return doc;
}

export async function optOut(userId: string) {
  const agent = await Agent.findOne({ userId }).select('_id');
  if (!agent) throw AppError.notFound();
  const doc = await ReferralParticipant.findOneAndUpdate({ agentId: agent._id, status: { $ne: 'suspended' } }, { $set: { status: 'opted_out' } }, { new: true });
  if (!doc) throw AppError.notFound();
  await audit('participant', doc._id.toString(), 'opted_out', { userId, role: 'agent' });
}

export async function setParticipantStatus(adminId: string, id: string, status: unknown, reason: unknown) {
  if (!mongoose.isValidObjectId(id)) throw AppError.notFound();
  if (status !== 'approved' && status !== 'suspended' && status !== 'pending') throw AppError.badRequest('INVALID_INPUT', 'Unknown status', 'status');
  const doc = await ReferralParticipant.findByIdAndUpdate(id, { $set: { status, reviewedBy: adminId, reviewedAt: new Date(), statusReason: typeof reason === 'string' ? reason.slice(0, 500) : undefined } }, { new: true });
  if (!doc) throw AppError.notFound();
  await audit('participant', id, `status:${status}`, { userId: adminId, role: 'admin' });
  return doc;
}
