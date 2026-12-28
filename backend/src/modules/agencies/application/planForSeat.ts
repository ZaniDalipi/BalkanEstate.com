import type { HydratedDocument } from 'mongoose';
import { tellAccount } from '../../../infrastructure/realtime/rooms';
import type { IAgency } from '../../../models/Agency';
import User, { type IUser } from '../../../models/User';
import { syncAccountPlan } from '../../billing';
import { startCodePlan } from '../infrastructure/codePlans';

/** An agent on a seat now has a code: their agent plan starts, and their open page takes it over. */
export const planForSeat = async (agency: IAgency, memberId: string, code: string, until: Date): Promise<HydratedDocument<IUser> | null> => {
  await startCodePlan(memberId, code, until);
  const user = await User.findById(memberId);
  if (user) {
    await syncAccountPlan(user, new Date(), agency);
    await user.save();
  }
  tellAccount(memberId, { type: 'plan-changed' });
  return user;
};
