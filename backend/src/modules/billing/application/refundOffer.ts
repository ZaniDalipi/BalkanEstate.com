import PaymentRecord, { type IPaymentRecord } from '../../../models/PaymentRecord';
import Product from '../../../models/Product';
import User from '../../../models/User';
import { notifyAdmins } from '../../../services/adminNotificationService';
import { AppError } from '../../../shared/http';
import { invoiceOfPayment } from '../domain/invoicePayment';
import { toMinor } from '../domain/money';
import { refundVerdict, type NoRefund, type RefundVerdict } from '../domain/refundPolicy';
import { currentSubscriptionOf } from './currentSubscription';

const PAID = { amount: { $gt: 0 }, transactionType: 'charge' };

/** What the refund policy says about one payment. The day they asked counts, not the day staff answer. */
export const refundVerdictOf = async (payment: IPaymentRecord, now = new Date()): Promise<RefundVerdict> => {
  const others = { ...PAID, userId: payment.userId, _id: { $ne: payment._id } };
  const [product, paidBefore, refundedBefore] = await Promise.all([
    Product.findOne({ productId: payment.productId }).select('billingPeriod').lean(),
    PaymentRecord.exists({ ...others, transactionDate: { $lt: payment.transactionDate } }),
    PaymentRecord.exists({ ...others, status: { $in: ['refunded', 'partially_refunded'] } }),
  ]);
  return refundVerdict({
    paidMinor: toMinor(payment.amount), boughtAt: payment.transactionDate, billingPeriod: product?.billingPeriod,
    paidBefore: paidBefore !== null, refundedBefore: refundedBefore !== null,
  }, payment.refundRequestedAt ?? now);
};

export interface RefundOffer {
  possible: boolean;
  reason?: NoRefund;
  amount: number;
  currency: string;
  until?: Date;
  invoice?: string;
  requestedAt?: Date;
}

const paymentOfNow = async (userId: string, now: Date): Promise<IPaymentRecord | null> => {
  const user = await User.findById(userId).select('activeSubscriptionId');
  if (!user) throw AppError.notFound('User not found');
  const subscription = await currentSubscriptionOf(user, now);
  return subscription && PaymentRecord.findOne({ ...PAID, subscriptionId: subscription._id, status: 'completed' }).sort({ transactionDate: -1 });
};

/** What the signed-in person can get back for the plan they have now. */
export const refundOfferFor = async (userId: string, now = new Date()): Promise<RefundOffer> => {
  const payment = await paymentOfNow(userId, now);
  if (!payment) return { possible: false, reason: 'nothing_paid', amount: 0, currency: 'EUR' };
  const verdict = await refundVerdictOf(payment, now);
  return {
    possible: verdict.possible, ...(verdict.possible === false ? { reason: verdict.reason } : {}), until: verdict.until,
    amount: payment.amount, currency: payment.currency, invoice: invoiceOfPayment(payment.storeTransactionId), requestedAt: payment.refundRequestedAt,
  };
};

/** Asks staff for the money back. Nothing changes until they sent it; asking again changes nothing. */
export const requestRefund = async (userId: string, note?: string, now = new Date()): Promise<RefundOffer> => {
  const offer = await refundOfferFor(userId, now);
  if (!offer.possible) throw new AppError(409, 'REFUND_NOT_POSSIBLE', 'The refund policy does not allow a refund for this plan.', undefined, { reason: offer.reason });
  const payment = await paymentOfNow(userId, now);
  if (!payment || payment.refundRequestedAt) return offer;
  const asked = await PaymentRecord.updateOne(
    { _id: payment._id, status: 'completed', refundRequestedAt: { $exists: false } }, { $set: { refundRequestedAt: now, refundRequestNote: note } },
  );
  if (asked.modifiedCount === 1) {
    const user = await User.findById(userId).select('name email').lean();
    notifyAdmins({ kind: 'refund_requested', name: user?.name ?? '', email: user?.email ?? '', amount: `${offer.amount.toFixed(2)} ${offer.currency}`, invoice: offer.invoice, note });
  }
  return { ...offer, requestedAt: now };
};
