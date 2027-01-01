import DiscountCode from '../../../models/DiscountCode';
import PaymentRecord from '../../../models/PaymentRecord';
import { AppError } from '../../../shared/http';
import { fromMinor, paymentOfInvoice, refundVerdictOf, takeBackPayment, toMinor } from '../../billing';
import { creditNoteNumber } from '../domain/invoice';
import Invoice, { type IInvoice } from '../infrastructure/models/Invoice';
import { makePlanCode, stopPlanCode } from '../infrastructure/planCodes';
import { findInvoice } from './sendInvoice';

/** What happens to an invoice after it was written. Every step is one conditional write, so doing it twice does it once. */

const CODE_DAYS = 365;
const wrongState = (): AppError => AppError.conflict('INVOICE_STATE', 'This is not possible in the current state of the invoice');

/** The money has arrived: the invoice is paid, and there is a code that starts the plan. */
export const markPaid = async (id: string, { paidOn, paymentReference, adminId }: { paidOn: Date; paymentReference?: string; adminId: string }): Promise<IInvoice> => {
  const invoice = await findInvoice(id);
  if (invoice.status !== 'open') throw wrongState();
  const { number, amountMinor, currency, productId, customer } = invoice;
  const code = await makePlanCode({ productId, to: { name: customer.name, email: customer.email }, validDays: CODE_DAYS, adminId, invoice: { number, amountMinor, currency } });
  const paid = await Invoice.findOneAndUpdate({ _id: id, status: 'open' }, { $set: { status: 'paid', paidOn, paymentReference, code: code.code } }, { new: true });
  if (paid) return paid;
  await DiscountCode.deleteOne({ _id: code._id });
  throw wrongState();
};

export const cancelInvoice = async (id: string): Promise<IInvoice> => {
  const cancelled = await Invoice.findOneAndUpdate({ _id: id, status: 'open' }, { $set: { status: 'cancelled' } }, { new: true });
  if (cancelled) return cancelled;
  await findInvoice(id);
  throw wrongState();
};

export interface Refund { askedOn?: Date; amount?: number; reason: string; outsidePolicy?: boolean }

const DAY = 86_400_000;

const checkPolicy = async (number: string, askedOn: Date): Promise<void> => {
  const payment = await PaymentRecord.findOne({ storeTransactionId: paymentOfInvoice(number) });
  // Nothing was used yet: the time for a refund starts with the plan
  if (!payment) return;
  // A day without a time: it may be the day the plan started
  if (askedOn.getTime() + DAY < payment.transactionDate.getTime()) throw AppError.badRequest('INVALID_FIELD', 'They cannot ask before the plan started.', 'askedOn');
  const verdict = await refundVerdictOf(payment, askedOn);
  if (verdict.possible === false) throw new AppError(409, 'OUTSIDE_POLICY', 'The refund policy does not cover this payment.', undefined, { reason: verdict.reason });
};

/** Ends what the invoice paid for: the running period, or the code when nobody used it. */
const takeBack = async (invoice: IInvoice, amount: number, reason: string, now: Date): Promise<void> => {
  if (invoice.code && await stopPlanCode(invoice.code)) return;
  const taken = await takeBackPayment({ transactionId: paymentOfInvoice(invoice.number), reason, amount }, now);
  if (!taken) throw AppError.conflict('PLAN_IS_STARTING', 'The customer is starting this plan right now. Please try again in a minute.');
};

/** Writes the credit note and ends the plan. It moves no money: staff send it from their bank. */
export const refundInvoice = async (id: string, { askedOn, amount, reason, outsidePolicy }: Refund, now = new Date()): Promise<IInvoice> => {
  const invoice = await findInvoice(id);
  if (invoice.status !== 'paid') throw wrongState();
  const amountMinor = amount === undefined ? invoice.amountMinor : toMinor(amount);
  if (amountMinor > invoice.amountMinor) throw AppError.badRequest('REFUND_TOO_HIGH', 'You cannot refund more than was paid.', 'amount');
  if (!outsidePolicy) await checkPolicy(invoice.number, askedOn ?? now);
  await takeBack(invoice, fromMinor(amountMinor), reason, now);
  const refund = { number: creditNoteNumber(invoice.number), at: now, askedOn, amountMinor, reason };
  const refunded = await Invoice.findOneAndUpdate({ _id: id, status: 'paid' }, { $set: { status: 'refunded', refund } }, { new: true });
  if (!refunded) throw wrongState();
  return refunded;
};
