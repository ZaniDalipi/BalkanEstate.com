import type { HydratedDocument, Types } from 'mongoose';
import Product, { type IProduct } from '../../../models/Product';
import Subscription, { type ISubscription } from '../../../models/Subscription';
import SubscriptionEvent from '../../../models/SubscriptionEvent';
import User, { type IUser } from '../../../models/User';
import { tellAccount } from '../../../infrastructure/realtime/rooms';
import { AppError } from '../../../shared/http';
import { isAgencyAgentProduct, NO_LISTING_OVERRIDE } from '../../../utils/planListingLimit';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { DATES_MESSAGE, datesProblem, GIVEN_BY_STAFF } from '../domain/givenPlan';
import { planAccess } from '../domain/planAccess';
import { writePlan } from '../infrastructure/userPlan';
import { currentSubscriptionOf } from './currentSubscription';
import { sellablePlan } from './sellablePlan';

export interface PlanGift {
  userId: string;
  /** Left out: the plan the account names now. */
  productId?: string;
  startsAt?: Date;
  /** Left out: the date the account has now. */
  expiresAt?: Date;
  /** For a plan chosen by the server itself, which must not depend on what the shop shows. */
  evenIfNotSold?: boolean;
  adminId?: string;
  reason?: string;
}

/** A plan the account already names may be extended after it left the shop. */
const planToGive = async (productId: string, gift: PlanGift, held?: string): Promise<IProduct | null> =>
  gift.evenIfNotSold || productId === held ? Product.findOne({ productId }) : sellablePlan(productId);

const readableName = (productId: string): string =>
  productId.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

/** The record to continue, or null for a new one: what somebody paid for another plan stays as it was. */
const recordToContinue = async (user: IUser, productId: string, running: ISubscription | null): Promise<ISubscription | null> => {
  const candidate = running
    ?? (user.activeSubscriptionId ? await Subscription.findById(user.activeSubscriptionId) : null)
    ?? await Subscription.findOne({ userId: user._id, productId }).sort({ expirationDate: -1 });
  if (!candidate) return null;
  return candidate.price > 0 && candidate.productId !== productId ? null : candidate;
};

/** Marks a record as given by staff: nobody paid for it, and no agency can take it back. */
const asGift = (userId: unknown): Pick<ISubscription, 'store' | 'price' | 'currency' | 'purchaseToken' | 'transactionId'> => {
  const token = `${GIVEN_BY_STAFF}${userId}_${Date.now()}`;
  return { store: 'web', price: 0, currency: 'EUR', purchaseToken: token, transactionId: token };
};

const saveRecord = async (user: IUser, productId: string, startDate: Date, expiresAt: Date, found: ISubscription | null) => {
  const dates = { startDate, expirationDate: expiresAt, renewalDate: expiresAt, status: 'active' as const, autoRenewing: false };
  if (!found) return Subscription.create({ userId: user._id, productId, isAcknowledged: true, ...dates, ...asGift(user._id) });
  // Their own purchase of this plan and a membership keep where they came from, only the dates change
  const keepsOrigin = found.productId === productId && (found.price > 0 || isAgencyAgentProduct(productId));
  found.set({
    productId, ...dates, ...(keepsOrigin ? {} : asGift(user._id)), lastUpdated: new Date(),
    canceledAt: undefined, canceledDate: undefined, willCancelAt: undefined, cancellationReason: undefined, gracePeriodEndDate: undefined,
    renewalReminderSent: false, expiryReminderSent: false, expiryWarningSent: false,
  });
  return found.save();
};

/** Staff give a plan, or change its dates: the account has it at once, everywhere, whatever it had before. */
export const givePlan = async (gift: PlanGift): Promise<{ user: HydratedDocument<IUser>; productId: string; expiresAt: Date }> => {
  const now = new Date();
  const user = await User.findById(gift.userId);
  if (!user) throw AppError.notFound('User not found');

  const productId = gift.productId ?? user.subscriptionPlan;
  if (!productId || productId === 'free') throw AppError.badRequest('PLAN_REQUIRED', 'Choose a plan.', 'subscriptionPlan');
  const expiresAt = gift.expiresAt ?? user.subscriptionExpiresAt;
  if (!expiresAt) throw AppError.badRequest('EXPIRY_REQUIRED', 'Choose an expiration date.', 'subscriptionExpiresAt');

  const running = await currentSubscriptionOf(user, now);
  const continues = running?.productId === productId;
  const startsAt = gift.startsAt ?? (continues ? running.startDate : now);
  const problem = datesProblem(startsAt, expiresAt, now);
  if (problem) {
    throw AppError.badRequest(problem, DATES_MESSAGE[problem], problem === 'STARTS_IN_FUTURE' ? 'subscriptionStartedAt' : 'subscriptionExpiresAt');
  }

  const [product, agency] = await Promise.all([planToGive(productId, gift, user.subscriptionPlan), memberAgencyOf(user._id)]);
  // The agency's own list decides: a profile that only names an agency gets nothing from it
  if (isAgencyAgentProduct(productId) && !agency) {
    throw AppError.badRequest('NOT_AN_AGENCY_MEMBER', 'This plan is only for members of an agency. Add the user to an agency first.', 'subscriptionPlan');
  }

  const record = await saveRecord(user, productId, startsAt, expiresAt, await recordToContinue(user, productId, running));
  const isOwner = !!agency && String(agency.ownerId) === String(user._id);
  const access = planAccess(productId, product, { isMember: !!agency, isOwner });
  writePlan(user, {
    productId, productName: product?.name ?? readableName(productId), startsAt, expiresAt,
    subscriptionId: record._id as Types.ObjectId, access,
    // Only new dates: a limit set by hand and this month's count stay
    keepLimits: continues && user.subscription?.tier === access.tier,
    listingOverride: access.tier === 'agency_agent' ? NO_LISTING_OVERRIDE : access.listingsLimit,
  });
  await user.save();
  if (agency && isOwner && access.tier === 'agency_owner') {
    // Their agency and its members live on the same plan
    agency.set({ 'subscription.status': 'active', 'subscription.startDate': startsAt, 'subscription.expiresAt': expiresAt });
    await agency.save();
  }

  await SubscriptionEvent.create({
    subscriptionId: record._id, userId: user._id, eventType: continues ? 'subscription_updated' : 'subscription_purchased', store: 'web',
    metadata: { activatedByAdmin: true, adminUserId: gift.adminId, reason: gift.reason, plan: productId, startedAt: startsAt, expiresAt },
  });
  tellAccount(user._id, { type: 'plan-changed' });
  return { user, productId, expiresAt };
};
