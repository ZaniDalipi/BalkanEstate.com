import type { HydratedDocument } from 'mongoose';
import Subscription from '../../../models/Subscription';
import SubscriptionEvent from '../../../models/SubscriptionEvent';
import User, { type IUser } from '../../../models/User';
import { tellAccount } from '../../../infrastructure/realtime/rooms';
import { AppError } from '../../../shared/http';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { agencyPlanRuns } from '../domain/agencyYear';
import { clearUserPlan } from '../infrastructure/userPlan';

/**
 * Staff take a plan away: it is over now. The date is moved too, because a
 * cancelled plan otherwise counts until the day it was paid for.
 */
export const endPlan = async (userId: string, by: { adminId?: string; reason?: string }): Promise<HydratedDocument<IUser>> => {
  const user = await User.findById(userId);
  if (!user) throw AppError.notFound('User not found');
  const agency = await memberAgencyOf(user._id);
  if (agency && agencyPlanRuns(agency) && ['agency_owner', 'agency_agent'].includes(user.subscription?.tier)) {
    // The agency would hand it out again on their next visit
    throw new AppError(409, 'PLAN_COMES_FROM_AGENCY',
      `This plan comes from the agency "${agency.name}". Deactivate the agency's subscription under Agencies, or remove the user from the agency.`);
  }
  const now = new Date();
  const reason = by.reason ?? 'Admin deactivation via User Manager';

  await Subscription.updateMany(
    { userId: { $in: [user._id, String(user._id)] }, expirationDate: { $gt: now } },
    { $set: { status: 'canceled', canceledAt: now, expirationDate: now, autoRenewing: false, cancellationReason: reason } },
  );
  const endedId = user.activeSubscriptionId ?? user._id;
  clearUserPlan(user);
  user.subscriptionStatus = 'canceled';
  user.subscriptionExpiresAt = undefined;
  if (user.subscription) user.subscription.status = 'canceled';
  await user.save();

  await SubscriptionEvent.create({
    subscriptionId: endedId, userId: user._id, eventType: 'subscription_canceled', store: 'web',
    metadata: { deactivatedByAdmin: true, adminUserId: by.adminId, reason },
  });
  tellAccount(user._id, { type: 'plan-changed' });
  return user;
};
