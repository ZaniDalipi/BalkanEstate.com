import type { IUser } from '../../users/models';
import type { IDiscountCode } from '../infrastructure/models/DiscountCode';
import { paymentProviderFactory, type PaymentResult } from '../infrastructure/paymentProviderFactory';
import { AppError } from '../../../shared/http/coded';
import { fromMinor, toMinor } from '../domain/money';
import { quoteFor } from '../domain/quote';
import { claimCode, releaseCode } from '../infrastructure/codeClaims';
import PaymentOrder from '../infrastructure/models/PaymentOrder';
import { moveOrder, newOrderId } from '../infrastructure/orders';
import { releaseOrderCode } from './releaseOrderCode';
import { sellablePlan } from './sellablePlan';
import { usableCode } from './usableCode';

export interface CheckoutInput {
  productId: string;
  countryCode: string;
  language: string;
  discountCode?: string;
  /** What the page showed. Never charged; only compared, so nobody pays a price they did not see. */
  shownAmount?: number;
}

/** Somebody who starts the same checkout again gets their code back from the unfinished one. */
const abandonOrdersWithCode = async (code: string, userId: string): Promise<void> => {
  const open = await PaymentOrder.find({ userId, discountCode: code.trim().toUpperCase(), codeHeld: true, status: 'created' });
  for (const order of open) {
    const moved = await moveOrder(order.orderId, 'expired', { reason: 'replaced_by_new_checkout' });
    if (moved) await releaseOrderCode(moved);
  }
};

const holdCode = async (code: IDiscountCode, userId: string): Promise<void> => {
  if (await claimCode(code._id as never, userId)) return;
  throw AppError.conflict('CODE_USED_UP', 'This code has just been used up');
};

export const startCheckout = async (user: IUser, input: CheckoutInput): Promise<PaymentResult & { amount: number; currency: string }> => {
  const userId = String(user._id);
  const plan = await sellablePlan(input.productId);
  const priceMinor = toMinor(plan.price);
  if (input.discountCode) await abandonOrdersWithCode(input.discountCode, userId);
  const code = input.discountCode ? await usableCode(input.discountCode, { userId, productId: plan.productId, priceMinor }) : null;
  const quote = quoteFor(plan, code);
  if (quote.payableMinor === 0) throw AppError.badRequest('NOTHING_TO_PAY', 'This plan costs nothing with this code. No payment is needed.');
  if (input.shownAmount !== undefined && toMinor(input.shownAmount) !== quote.payableMinor) {
    throw new AppError(409, 'PRICE_CHANGED', 'The price has changed. Please reload the page and try again.', 'amount', {
      amount: fromMinor(quote.payableMinor), currency: quote.currency,
    });
  }

  if (code) await holdCode(code, userId);
  const orderId = newOrderId();
  try {
    await PaymentOrder.create({
      orderId, userId, productId: plan.productId, amountMinor: quote.payableMinor, listMinor: quote.listMinor, currency: quote.currency,
      discountCodeId: code?._id, discountCode: code?.code, codeHeld: Boolean(code), history: [{ status: 'created' }],
    });
  } catch (error) {
    if (code) await releaseCode(code._id as never, userId);
    throw error;
  }

  const [firstName, ...rest] = (user.name ?? '').split(' ');
  const payment = await paymentProviderFactory.createPayment({
    orderId, amountMinor: quote.payableMinor, currency: quote.currency, userId, userEmail: user.email, countryCode: input.countryCode,
    productId: plan.productId, planName: plan.name, planInterval: plan.billingPeriod === 'yearly' ? 'year' : 'month',
    language: input.language, firstName, lastName: rest.join(' '), discountCode: code?.code,
  });
  if (!payment.success) {
    const failed = await moveOrder(orderId, 'failed', { reason: 'provider_refused' });
    if (failed) await releaseOrderCode(failed);
    throw new AppError(503, 'PAYMENT_NOT_AVAILABLE', 'Online payment is not available right now. Please try again later.');
  }
  return { ...payment, orderId, amount: fromMinor(quote.payableMinor), currency: quote.currency };
};
