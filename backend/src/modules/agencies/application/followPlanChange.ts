import Agency from '../../../models/Agency';
import User from '../../../models/User';
import { tellAccount } from '../../../infrastructure/realtime/rooms';
import { settleHiddenListings } from '../../properties/application/hideExtraListings';
import { syncAccountPlan } from '../../billing';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { forgetShownAgencies } from '../infrastructure/shownAgencies';
import { followOwnersPlan } from './agencyPlan';
import { settleSeats } from './settleSeats';

/** After a plan was bought, given, changed or ended: the account, the agency's seats and the hidden listings follow it. */
export const followPlanChange = async (userId: unknown): Promise<void> => {
  const owned = await Agency.findOne({ ownerId: userId });
  if (owned) await followOwnersPlan(owned);
  const agency = await memberAgencyOf(userId);
  if (agency) await settleSeats(agency._id);

  const user = await User.findById(userId);
  if (!user) return;
  await syncAccountPlan(user);
  await user.save();
  await settleHiddenListings(user);
  await forgetShownAgencies();
  tellAccount(userId, { type: 'plan-changed' });
};
