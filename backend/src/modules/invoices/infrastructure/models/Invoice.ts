import mongoose, { Schema, type Document } from 'mongoose';
import { INVOICE_STATUSES, type Customer, type InvoiceStatus, type Seller } from '../../domain/invoice';

export interface InvoiceRefund { number: string; at: Date; askedOn?: Date; amountMinor: number; reason: string }

/** One invoice, with everything that is printed on it as it was on that day. */
export interface IInvoice extends Document<mongoose.Types.ObjectId> {
  number: string;
  status: InvoiceStatus;
  seller: Seller;
  customer: Customer;
  productId: string;
  planName: string;
  billingPeriod?: string;
  /** What the customer pays, VAT included, in cents. */
  amountMinor: number;
  currency: string;
  issuedAt: Date;
  dueAt: Date;
  note?: string;
  paidOn?: Date;
  paymentReference?: string;
  /** What starts the plan. Made when the money has arrived. */
  code?: string;
  refund?: InvoiceRefund;
  /** The last time it went out by email. */
  sentAt?: Date;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const optionalText = { type: String };
const requiredText = { type: String, required: true };

const sellerSchema = new Schema<Seller>({
  companyName: requiredText, address: requiredText, country: requiredText, registrationNumber: optionalText, taxNumber: optionalText,
  email: requiredText, phone: optionalText, bankName: requiredText, accountHolder: requiredText, iban: requiredText, swift: optionalText,
  vatRate: { type: Number, required: true, min: 0, max: 30 }, footer: optionalText,
}, { _id: false });

const customerSchema = new Schema<Customer>({
  name: requiredText, email: requiredText, company: optionalText, address: optionalText, country: optionalText, taxNumber: optionalText,
}, { _id: false });

const refundSchema = new Schema<InvoiceRefund>({
  number: requiredText, at: { type: Date, required: true }, askedOn: Date, amountMinor: { type: Number, required: true, min: 1 }, reason: requiredText,
}, { _id: false });

const invoiceSchema = new Schema<IInvoice>({
  number: { type: String, required: true, unique: true },
  status: { type: String, enum: INVOICE_STATUSES, default: 'open', index: true },
  seller: { type: sellerSchema, required: true },
  customer: { type: customerSchema, required: true },
  productId: requiredText, planName: requiredText, billingPeriod: optionalText,
  amountMinor: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  currency: requiredText,
  issuedAt: { type: Date, required: true }, dueAt: { type: Date, required: true },
  note: optionalText, paidOn: Date, paymentReference: optionalText, code: optionalText,
  refund: { type: refundSchema }, sentAt: Date,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
invoiceSchema.index({ createdAt: -1 });

export default (mongoose.models.Invoice as mongoose.Model<IInvoice>) || mongoose.model<IInvoice>('Invoice', invoiceSchema);

/** Company and bank details for new invoices: one document. */
interface SellerRecord { _id: string; seller: Seller }
export const InvoiceSeller = (mongoose.models.InvoiceSeller as mongoose.Model<SellerRecord>)
  || mongoose.model<SellerRecord>('InvoiceSeller', new Schema<SellerRecord>({ _id: String, seller: { type: sellerSchema, required: true } }));

/** The last number given in a year. */
interface Counter { _id: string; last: number }
export const InvoiceCounter = (mongoose.models.InvoiceCounter as mongoose.Model<Counter>)
  || mongoose.model<Counter>('InvoiceCounter', new Schema<Counter>({ _id: String, last: { type: Number, default: 0 } }));
