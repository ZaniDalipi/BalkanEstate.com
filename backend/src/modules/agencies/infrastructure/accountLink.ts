import type { HydratedDocument, Types } from 'mongoose';
import Agent from '../../../models/Agent';
import type { IAgency } from '../../../models/Agency';
import type { IUser } from '../../../models/User';

type Account = HydratedDocument<IUser>;
const INDEPENDENT = 'Independent Agent';

/** Which agency an account names; the agency's own list decides who really is in it. The caller saves the account. */
export const linkAccount = async (user: Account, agency: Pick<IAgency, '_id' | 'name' | 'ownerId'>, couponCode?: string): Promise<void> => {
  const agencyId = agency._id as Types.ObjectId;
  const isOwner = String(agency.ownerId) === String(user._id);
  const before = String(user.agency?.agencyId) === String(agencyId) ? user.agency : undefined;
  const code = couponCode ?? before?.couponCode;
  user.agencyId = agencyId;
  user.agencyName = agency.name;
  user.agency = {
    agencyId, role: isOwner ? 'owner' : 'agent', joinedAt: before?.joinedAt ?? new Date(), ...(code ? { couponCode: code } : {}),
  };
  user.isEnterpriseTier = isOwner;
  await Agent.updateOne({ userId: user._id }, { $set: { agencyId, agencyName: agency.name } });
};

export const unlinkAccount = async (user: Account): Promise<void> => {
  user.agencyId = undefined;
  user.agencyName = undefined;
  user.isEnterpriseTier = false;
  if (user.agency) user.set('agency', { role: 'none' });
  await Agent.updateOne({ userId: user._id }, { $set: { agencyName: INDEPENDENT }, $unset: { agencyId: 1 } });
};
