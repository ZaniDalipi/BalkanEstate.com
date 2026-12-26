import mongoose from 'mongoose';
import { IUser } from '../models/User';
import { ISubscription } from '../models/Subscription';
import { AGENCY_AGENT_PRODUCT_ID } from '../utils/planListingLimit';

/**
 * Copy a member's plan from its Subscription document onto the user. The admin's
 * user editor and the posting checks read these fields, so a plan that only
 * lives in the document looks like no plan (or one that ended with an earlier
 * membership). The caller saves the user.
 */
export const recordAgencyMemberPlan = (
  user: IUser,
  subscription: ISubscription,
  productName = 'Agency Pro'
): void => {
  user.isSubscribed = true;
  user.subscriptionStatus = 'active';
  user.subscriptionPlan = AGENCY_AGENT_PRODUCT_ID;
  user.subscriptionProductName = productName;
  user.subscriptionStartedAt = subscription.startDate;
  user.subscriptionExpiresAt = subscription.expirationDate;
  user.activeSubscriptionId = subscription._id as mongoose.Types.ObjectId;
};
