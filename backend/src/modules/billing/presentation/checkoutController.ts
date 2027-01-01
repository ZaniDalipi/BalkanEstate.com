import type { Request } from 'express';
import type { IUser } from '../../../models/User';
import User from '../../../models/User';
import { COUNTRY_PROVIDER_MAP, paymentProviderFactory } from '../../../services/paymentProviderFactory';
import { AppError, handle } from '../../../shared/http';
import { number, oneOf, optional, readFields, text, type Reader } from '../../../shared/validation';
import { redeemPlanCode, startFreeSubscription } from '../application/freeSubscription';
import { startCheckout } from '../application/startCheckout';

const COUNTRIES = Object.keys(COUNTRY_PROVIDER_MAP);
const productId = text({ max: 100, pattern: /^[A-Za-z0-9_-]+$/ });
const discountCode = text({ min: 3, max: 50, pattern: /^[A-Za-z0-9_-]+$/ });
const country: Reader<string> = (raw) => oneOf(COUNTRIES)(typeof raw === 'string' ? raw.trim().toUpperCase() : raw);

const accountOf = async (req: Request): Promise<IUser> => {
  const user = await User.findById((req.user as IUser | undefined)?._id);
  if (!user) throw AppError.unauthorized('User not authenticated');
  return user;
};

/** POST /api/payments/create-payment — plan name and interval in the request are ignored: the product decides. */
export const createPayment = handle(async (req, res) => {
  const input = readFields(req.body, {
    productId, countryCode: optional(country), language: optional(text({ min: 2, max: 5 })), discountCode: optional(discountCode),
    amount: optional(number({ min: 0, max: 100_000 })),
  });
  const user = await accountOf(req);
  const home = (user.country ?? '').toUpperCase();
  const countryCode = input.countryCode ?? (COUNTRIES.includes(home) ? home : 'GR');
  const payment = await startCheckout(user, {
    productId: input.productId, countryCode, language: input.language ?? 'en', discountCode: input.discountCode, shownAmount: input.amount,
  });
  res.status(200).json({
    success: true, provider: payment.provider, paymentUrl: payment.paymentUrl, orderId: payment.orderId,
    amount: payment.amount, currency: payment.currency, countryCode, providerInfo: paymentProviderFactory.getProviderInfo(payment.provider),
  });
}, 'Error creating payment');

const started = ({ plan, code, subscription }: Awaited<ReturnType<typeof startFreeSubscription>>) => ({
  success: true,
  message: 'Free subscription activated successfully',
  subscriptionId: String(subscription._id),
  subscription: {
    id: subscription._id, plan: plan.productId, productName: plan.name, source: 'web', couponCode: code,
    expiresAt: subscription.expirationDate, status: subscription.status,
  },
});

/** POST /api/payments/apply-free-subscription */
export const applyFreeSubscription = handle(async (req, res) => {
  const input = readFields(req.body, { productId, discountCode });
  res.status(200).json(started(await startFreeSubscription(String((await accountOf(req))._id), input)));
}, 'Error applying free subscription');

/** POST /api/payments/redeem-code — for a code that belongs to one plan, such as the one sent after a bank transfer. */
export const redeemCode = handle(async (req, res) => {
  const input = readFields(req.body, { discountCode });
  res.status(200).json(started(await redeemPlanCode(String((await accountOf(req))._id), input.discountCode)));
}, 'Error using this code');
