import type { IUser } from '../../../models/User';
import { invalidateCache } from '../../../middleware/cache';
import { handle } from '../../../shared/http';
import { date, flag, objectId, optional, readFields, text } from '../../../shared/validation';
import { endPlan } from '../application/endPlan';
import { givePlan } from '../application/givePlan';

const showPlanEverywhere = (): void => {
  invalidateCache('/api/agents');
  invalidateCache('/api/properties');
};

/**
 * PATCH /api/admin/subscriptions/manage/:userId
 * `isSubscribed: false` ends the plan. Anything else gives the named plan, or
 * new dates to the one the account has, and always leaves it working.
 */
export const manageUserSubscription = handle(async (req, res) => {
  const { userId } = readFields(req.params, { userId: objectId() });
  const { isSubscribed, subscriptionPlan, subscriptionStartedAt, subscriptionExpiresAt, reason } = readFields(req.body, {
    isSubscribed: optional(flag()),
    subscriptionPlan: optional(text({ max: 100 })),
    subscriptionStartedAt: optional(date()),
    subscriptionExpiresAt: optional(date()),
    reason: optional(text({ max: 1_000 })),
  });
  const adminId = req.user ? String((req.user as IUser)._id) : undefined;

  if (isSubscribed === false) {
    const user = await endPlan(userId, { adminId, reason });
    showPlanEverywhere();
    res.json({ success: true, message: `Subscription deactivated for ${user.email}` });
    return;
  }

  const { user, productId, expiresAt } = await givePlan({
    userId, productId: subscriptionPlan, startsAt: subscriptionStartedAt, expiresAt: subscriptionExpiresAt, adminId, reason,
  });
  showPlanEverywhere();
  res.json({
    success: true,
    message: `Subscription active for ${user.email}`,
    plan: { productId, productName: user.subscriptionProductName, tier: user.subscription.tier, listingsLimit: user.subscription.listingsLimit, expiresAt },
  });
}, 'Error managing subscription');
