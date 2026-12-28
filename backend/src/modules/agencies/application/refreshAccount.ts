import type { HydratedDocument } from 'mongoose';
import type { IAgency } from '../../../models/Agency';
import type { ISubscription } from '../../../models/Subscription';
import type { IUser } from '../../../models/User';
import { syncAccountPlan } from '../../billing';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { linkAccount, unlinkAccount } from '../infrastructure/accountLink';

const namesAgency = (user: IUser, { _id }: Pick<IAgency, '_id'>): boolean =>
  String(user.agencyId) === String(_id) && String(user.agency?.agencyId) === String(_id) && !!user.agencyName && user.agencyName !== 'Independent Agent';

/**
 * Brings an account in line with what it really has: the agency whose list it
 * stands in, and the plan it pays for or was given. Being in an agency gives
 * no plan. The caller saves the account.
 */
export const refreshAccount = async (user: HydratedDocument<IUser>): Promise<{ plan: ISubscription | null; changed: boolean }> => {
  const agency = await memberAgencyOf(user._id);
  const before = user.subscription?.tier ?? 'free';
  if (agency && !namesAgency(user, agency)) await linkAccount(user, agency);
  if (!agency && user.agencyId) await unlinkAccount(user);
  const plan = await syncAccountPlan(user, new Date(), agency);
  return { plan, changed: before !== (user.subscription?.tier ?? 'free') };
};
