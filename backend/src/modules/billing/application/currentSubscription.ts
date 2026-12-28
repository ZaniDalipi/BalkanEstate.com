import Subscription, { type ISubscription } from '../../../models/Subscription';
import type { IAgency } from '../../../models/Agency';
import type { IUser } from '../../../models/User';
import { isAgencyAgentProduct } from '../../../utils/planListingLimit';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { agencyPlanRuns } from '../domain/agencyYear';
import { planKindOf } from '../domain/planAccess';

const RUNNING = ['active', 'trial', 'grace'];
/** Ended by the person, but paid for: it still counts until the date. */
const RUNNING_OUT = ['pending_cancellation', 'canceled'];

type AgencyOf = Pick<IAgency, 'ownerId' | 'subscription'> | null;

const isAgencyPlan = (one: ISubscription): boolean => !isAgencyAgentProduct(one.productId) && planKindOf(one.productId) === 'agency';

/**
 * The plan an account shows. An agency's owner has their agency's plan, also
 * next to a Pro of their own. Otherwise the one the account points to wins (the
 * last one bought or given), and without that the one that lasts longest. A
 * plan from an agency's code only counts while they are in it and it runs.
 */
export const currentSubscriptionOf = async (
  user: Pick<IUser, '_id' | 'activeSubscriptionId'>, now = new Date(), memberOf?: AgencyOf,
): Promise<ISubscription | null> => {
  const agency = memberOf === undefined ? await memberAgencyOf(user._id) : memberOf;
  const runs = agencyPlanRuns(agency, now);
  const plans = (await Subscription.find({
    userId: { $in: [user._id, String(user._id)] }, status: { $in: [...RUNNING, ...RUNNING_OUT] }, expirationDate: { $gt: now },
  }).sort({ expirationDate: -1 })).filter((one) => !isAgencyAgentProduct(one.productId) || runs || one.keepsWithoutAgency === true);

  const ofAgency = runs && String(agency?.ownerId) === String(user._id) ? plans.find(isAgencyPlan) : undefined;
  if (ofAgency) return ofAgency;
  for (const status of [RUNNING, RUNNING_OUT]) {
    const some = plans.filter((one) => status.includes(one.status));
    if (some.length > 0) return some.find((one) => String(one._id) === String(user.activeSubscriptionId)) ?? some[0];
  }
  return null;
};
