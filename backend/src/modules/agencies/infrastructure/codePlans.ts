import Subscription, { type ISubscription } from '../../../models/Subscription';
import SubscriptionEvent from '../../../models/SubscriptionEvent';
import { AGENCY_AGENT_PRODUCT_ID } from '../../../utils/planListingLimit';

/** The plan an agent has from their agency's code. It is a record of its own: a plan somebody pays for is never touched. */

const RUNS = { $in: ['active', 'trial', 'grace', 'pending_cancellation', 'canceled'] };
const ofMember = (userId: unknown) => ({ userId: { $in: [userId, String(userId)] }, productId: AGENCY_AGENT_PRODUCT_ID });

export const startCodePlan = async (userId: unknown, code: string, until: Date): Promise<ISubscription> => {
  const token = `${code}_${String(userId)}`;
  const now = new Date();
  await endCodePlan(userId, 'Replaced by a new code', token);
  return Subscription.findOneAndUpdate(
    { store: 'agency_coupon', transactionId: token },
    {
      $set: {
        userId, productId: AGENCY_AGENT_PRODUCT_ID, purchaseToken: token, status: 'active', renewalDate: until, expirationDate: until,
        autoRenewing: false, price: 0, currency: 'EUR', isAcknowledged: true, expiryReminderSent: false, renewalReminderSent: false, expiryWarningSent: false,
      },
      $unset: { canceledAt: 1, cancellationReason: 1, keepsWithoutAgency: 1 },
      $setOnInsert: { startDate: now },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
};

/** Ends it now. Returns whether there was one. */
export const endCodePlan = async (userId: unknown, reason: string, exceptToken?: string): Promise<boolean> => {
  const now = new Date();
  const running = await Subscription.find({ ...ofMember(userId), status: RUNS, expirationDate: { $gt: now }, ...(exceptToken ? { transactionId: { $ne: exceptToken } } : {}) });
  for (const plan of running) {
    plan.set({ status: 'canceled', autoRenewing: false, canceledAt: now, expirationDate: now, cancellationReason: reason, keepsWithoutAgency: undefined });
    await plan.save();
    await SubscriptionEvent.create({ subscriptionId: plan._id, userId, eventType: 'subscription_canceled', store: plan.store, metadata: { reason } });
  }
  return running.length > 0;
};

/** For a few days more, without the agency. */
export const keepCodePlanFor = async (userId: unknown, until: Date): Promise<boolean> => {
  const result = await Subscription.updateMany(
    { ...ofMember(userId), status: RUNS, expirationDate: { $gt: new Date() } },
    [{ $set: { keepsWithoutAgency: true, expirationDate: { $min: ['$expirationDate', until] }, renewalDate: { $min: ['$expirationDate', until] } } }],
  );
  return result.modifiedCount > 0;
};
