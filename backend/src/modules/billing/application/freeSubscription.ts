import DiscountCode, { type IDiscountCode } from '../../../models/DiscountCode';
import Product, { type IProduct } from '../../../models/Product';
import Subscription from '../../../models/Subscription';
import { processSubscriptionPayment } from '../../../services/subscriptionPaymentService';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError } from '../../../shared/http';
import { paymentOfInvoice } from '../domain/invoicePayment';
import { fromMinor, toMinor } from '../domain/money';
import { quoteFor } from '../domain/quote';
import { claimCode, releaseCode } from '../infrastructure/codeClaims';
import { sellablePlan } from './sellablePlan';
import { usableCode } from './usableCode';

interface PlanStart { productId: string; discountCode: string }

const storedCode = (raw: string): Promise<IDiscountCode | null> => DiscountCode.findOne({ code: raw.trim().toUpperCase() });

/** A plan somebody already paid for starts also after it left the shop. */
const planFor = async (productId: string, isPaid: boolean): Promise<IProduct> =>
  (isPaid ? await Product.findOne({ productId }) : null) ?? sellablePlan(productId);

/** What the plan counts as bought for: nothing with a free code, the invoice's amount with the code of a paid invoice. */
const paymentWith = (code: IDiscountCode, userId: string, currency: string) => (code.invoice?.number
  ? { amount: fromMinor(code.invoice.amountMinor), currency: code.invoice.currency, transactionId: paymentOfInvoice(code.invoice.number), hasInvoice: true }
  : { amount: 0, currency, transactionId: `code_${String(code._id)}_${userId}`, discountCode: code.code });

/** Starts a plan with a code that covers the whole price. The code is taken first and given back if the plan does not start. */
export const startFreeSubscription = async (userId: string, input: PlanStart) => {
  const isPaid = Boolean((await storedCode(input.discountCode))?.invoice?.number);
  const plan = await planFor(input.productId, isPaid);
  // Who pays for the next period before this one ends gets it added
  const running = !isPaid && await Subscription.exists({
    userId, productId: plan.productId, status: { $in: ['active', 'grace'] }, expirationDate: { $gt: new Date() },
  });
  if (running) throw AppError.badRequest('ALREADY_SUBSCRIBED', 'You already have an active subscription for this plan');

  const code = await usableCode(input.discountCode, { userId, productId: plan.productId, priceMinor: toMinor(plan.price) });
  const quote = quoteFor(plan, code);
  if (quote.payableMinor > 0) {
    throw new AppError(402, 'CODE_NOT_FULL', 'This discount code does not cover the whole price of this plan.', 'discountCode', {
      amount: fromMinor(quote.payableMinor), currency: quote.currency,
    });
  }

  const codeId = code._id as never;
  if (!(await claimCode(codeId, userId))) throw AppError.conflict('CODE_USED_UP', 'This code has just been used up');
  try {
    const { subscription } = await processSubscriptionPayment({
      userId, productId: plan.productId, store: 'web', paidByUser: true, ...paymentWith(code, userId, quote.currency),
    });
    recordSecurityEvent({ type: 'promo.redeemed', userId, details: { codeId: String(code._id), source: code.source, productId: plan.productId } });
    return { plan, code: code.code, subscription };
  } catch (error) {
    await releaseCode(codeId, userId);
    throw error;
  }
};

/** The same, for a code that says itself which plan it is for: nobody has to look for the right one. */
export const redeemPlanCode = async (userId: string, discountCode: string) => {
  const code = await storedCode(discountCode);
  if (code && !code.onlyPlan) throw AppError.badRequest('CODE_NEEDS_PLAN', 'Choose a plan first and enter this code there.', 'discountCode');
  // Refuses, and counts the guess
  if (!code?.onlyPlan) await usableCode(discountCode, { userId, productId: '', priceMinor: 0 });
  if (code && code.usedCount >= code.usageLimit) throw AppError.badRequest('CODE_USED_UP', 'This code has already been used', 'discountCode');
  return startFreeSubscription(userId, { productId: code?.onlyPlan ?? '', discountCode });
};
