import Subscription from '../../../models/Subscription';
import { processSubscriptionPayment } from '../../../services/subscriptionPaymentService';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError } from '../../../shared/http';
import { fromMinor, toMinor } from '../domain/money';
import { quoteFor } from '../domain/quote';
import { claimCode, releaseCode } from '../infrastructure/codeClaims';
import { sellablePlan } from './sellablePlan';
import { usableCode } from './usableCode';

/** Starts a plan with a code that covers the whole price. The code is taken first and given back if the plan does not start. */
export const startFreeSubscription = async (userId: string, input: { productId: string; discountCode: string }) => {
  const plan = await sellablePlan(input.productId);
  const running = await Subscription.exists({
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
      userId, productId: plan.productId, store: 'web', amount: 0, currency: quote.currency, paidByUser: true,
      transactionId: `code_${String(code._id)}_${userId}`, discountCode: code.code,
    });
    recordSecurityEvent({ type: 'promo.redeemed', userId, details: { codeId: String(code._id), source: code.source, productId: plan.productId } });
    return { plan, code: code.code, subscription };
  } catch (error) {
    await releaseCode(codeId, userId);
    throw error;
  }
};
