import PaymentRecord, { type IPaymentRecord } from '../../../models/PaymentRecord';
import { escapeRegex } from '../../../utils/escapeRegex';
import { fromMinor, paymentOfInvoice, refundVerdictOf, type NoRefund } from '../../billing';
import type { InvoiceStatus } from '../domain/invoice';
import Invoice, { type IInvoice } from '../infrastructure/models/Invoice';

const PAGE_SIZE = 20;

export interface InvoiceView {
  id: string;
  number: string;
  status: InvoiceStatus;
  customer: IInvoice['customer'];
  productId: string;
  planName: string;
  amount: number;
  currency: string;
  issuedAt: Date;
  dueAt: Date;
  paidOn?: Date;
  paymentReference?: string;
  code?: string;
  sentAt?: Date;
  refund?: { number: string; at: Date; amount: number; reason: string };
  /** Set once the customer used the code. */
  plan?: { startedAt: Date; by?: string; refundRequestedAt?: Date; refundNote?: string; refundPossible: boolean; refundUntil?: Date; noRefund?: NoRefund };
}

const planOf = async (payment: IPaymentRecord): Promise<InvoiceView['plan']> => {
  const verdict = await refundVerdictOf(payment);
  return {
    startedAt: payment.transactionDate, by: payment.userEmail, refundRequestedAt: payment.refundRequestedAt, refundNote: payment.refundRequestNote,
    refundPossible: verdict.possible, refundUntil: verdict.until, ...(verdict.possible === false ? { noRefund: verdict.reason } : {}),
  };
};

export const viewInvoice = async (invoice: IInvoice): Promise<InvoiceView> => {
  const { number, status, customer, productId, planName, currency, issuedAt, dueAt, paidOn, paymentReference, code, sentAt, refund } = invoice;
  const payment = paidOn ? await PaymentRecord.findOne({ storeTransactionId: paymentOfInvoice(number) }) : null;
  return {
    id: String(invoice._id), number, status, customer, productId, planName, amount: fromMinor(invoice.amountMinor), currency, issuedAt, dueAt, paidOn, paymentReference, code, sentAt,
    refund: refund && { number: refund.number, at: refund.at, amount: fromMinor(refund.amountMinor), reason: refund.reason },
    plan: payment ? await planOf(payment) : undefined,
  };
};

export const listInvoices = async ({ status, search, page = 1 }: { status?: InvoiceStatus; search?: string; page?: number }) => {
  const like = search ? new RegExp(escapeRegex(search), 'i') : null;
  const filter = {
    ...(status ? { status } : {}),
    ...(like ? { $or: [{ number: like }, { 'customer.name': like }, { 'customer.company': like }, { 'customer.email': like }] } : {}),
  };
  const [invoices, total] = await Promise.all([
    Invoice.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE), Invoice.countDocuments(filter),
  ]);
  return { items: await Promise.all(invoices.map(viewInvoice)), total, page, pageSize: PAGE_SIZE };
};
