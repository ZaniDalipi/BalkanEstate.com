import { ownPro, holderOf } from '../../billing';
import Agency, { type IAgency } from '../../../models/Agency';
import Product from '../../../models/Product';
import type { IUser } from '../../../models/User';
import { getNextMonthStart } from '../../../utils/monthlyQuota';
import { agencyCouponPool, couponsThisMonth, proCoupons } from '../../promotions';
import { usageLine, type UsageLine } from '../domain/limits';

interface CouponHolder {
  line: UsageLine;
  /** The account the codes are made for: the owner's, when an agency shares them. */
  accountId: string;
  agency: IAgency | null;
}

const NAME = 'promotion_coupons';

/** Promotion coupons this month: of their own Pro, or else what their agency shares. */
export const couponsOfPerson = async (user: Pick<IUser, '_id'>): Promise<CouponHolder> => {
  const holder = await holderOf(user);
  const userId = String(user._id);
  const renewsAt = getNextMonthStart();
  const pro = ownPro(holder.plans);
  if (!pro && holder.membership?.runs) {
    const agency = await Agency.findById(holder.membership.agencyId);
    if (agency) {
      const { monthly, used } = await agencyCouponPool(agency);
      return { line: usageLine({ name: NAME, allowed: monthly, used, renewsAt, sharedBy: agency.name, mayAsk: holder.membership.isOwner }), accountId: String(agency.ownerId), agency };
    }
  }
  const product = pro ? await Product.findOne({ productId: pro.productId }).lean() : null;
  const { used, usable } = pro ? await proCoupons(userId, product, pro.expirationDate) : await couponsThisMonth(userId);
  return { line: usageLine({ name: NAME, allowed: used + usable.length, used, renewsAt, proHelps: !pro }), accountId: userId, agency: null };
};
