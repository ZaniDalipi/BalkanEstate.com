import type { IAgency } from '../../../models/Agency';
import { tellAccount } from '../../../infrastructure/realtime/rooms';
import Subscription from '../../../models/Subscription';
import { messages } from '../domain/messages';
import { LEAVE_NOTICE_DAYS } from '../domain/seats';
import { keepCodePlanFor } from '../infrastructure/codePlans';
import { tell } from '../infrastructure/tell';
import { releaseAccount } from './endMembership';

/** The free year ends with the agency; a plan the owner paid for stays theirs until its date. */
const endFreeOwnerPlan = (ownerId: unknown) => {
  const now = new Date();
  return Subscription.updateMany(
    { userId: { $in: [ownerId, String(ownerId)] }, store: 'agency_creation', price: 0, expirationDate: { $gt: now } },
    { $set: { status: 'canceled', canceledAt: now, expirationDate: now, autoRenewing: false, cancellationReason: 'Agency deleted' } },
  );
};

/** Deletes an agency. Its agents keep what they pay for; a plan from a code runs a few days more. */
export const closeAgency = async (agency: IAgency): Promise<{ agents: number }> => {
  const planUntil = new Date(Date.now() + LEAVE_NOTICE_DAYS * 86_400_000);
  const agents = agency.agents.filter((id) => String(id) !== String(agency.ownerId));
  const withCode = new Set<string>();
  for (const userId of agents) if (await keepCodePlanFor(userId, planUntil)) withCode.add(String(userId));
  await endFreeOwnerPlan(agency.ownerId);
  await agency.deleteOne();

  for (const userId of [agency.ownerId, ...agents]) {
    await releaseAccount(userId);
    tellAccount(userId, { type: 'plan-changed' });
  }
  for (const userId of agents) await tell(userId, messages.agencyDeleted(agency, withCode.has(String(userId)) ? planUntil : null));
  return { agents: agents.length };
};
