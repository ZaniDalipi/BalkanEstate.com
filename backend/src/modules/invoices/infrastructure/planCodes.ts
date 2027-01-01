import DiscountCode, { type IDiscountCode } from '../../../models/DiscountCode';
import { generateSecureDiscountCode } from '../../../utils/secureRandom';

const DAY = 86_400_000;

export interface NewPlanCode {
  productId: string;
  to: { name: string; email: string };
  validDays: number;
  adminId: string;
  /** The paid invoice it is for; without one it is a free code. */
  invoice?: IDiscountCode['invoice'];
}

/** A code that starts exactly this plan, once, for one account. */
export const makePlanCode = async ({ productId, to, validDays, adminId, invoice }: NewPlanCode, now = new Date()): Promise<IDiscountCode> =>
  DiscountCode.create({
    code: generateSecureDiscountCode('PLAN'), discountType: 'percentage', discountValue: 100, usageLimit: 1,
    validFrom: now, validUntil: new Date(now.getTime() + validDays * DAY), applicablePlans: [productId], onlyPlan: productId, sentTo: to, invoice,
    source: invoice ? 'invoice' : 'gift', description: invoice ? `Paid with invoice ${invoice.number}` : `Free plan for ${to.email}`, createdBy: adminId,
  });

/** Stops a code that nobody used yet. False when somebody was faster. */
export const stopPlanCode = async (code: string): Promise<boolean> =>
  (await DiscountCode.updateOne({ code, usedCount: 0 }, { $set: { isActive: false } })).matchedCount === 1;

export const markCodeSent = async (code: string, now = new Date()): Promise<void> => {
  await DiscountCode.updateOne({ code }, { $set: { isSent: true, sentAt: now } });
};
