import { sellablePlan, toMinor } from '../../billing';
import type { Customer } from '../domain/invoice';
import Invoice, { type IInvoice } from '../infrastructure/models/Invoice';
import { nextInvoiceNumber } from '../infrastructure/numbers';
import { requireSeller } from './seller';

const DAY = 86_400_000;
const DUE_DAYS = 14;

export interface NewInvoice {
  customer: Customer;
  productId: string;
  /** What was agreed. Left out: the price of the plan. */
  amount?: number;
  dueDays?: number;
  note?: string;
  adminId: string;
}

export const createInvoice = async ({ customer, productId, amount, dueDays = DUE_DAYS, note, adminId }: NewInvoice, now = new Date()): Promise<IInvoice> => {
  const [seller, plan] = await Promise.all([requireSeller(), sellablePlan(productId)]);
  return Invoice.create({
    // Last, so a refused invoice leaves no gap in the numbers
    number: await nextInvoiceNumber(now), seller, customer, productId: plan.productId, planName: plan.name, billingPeriod: plan.billingPeriod,
    amountMinor: toMinor(amount ?? plan.price), currency: (plan.currency || 'EUR').toUpperCase(), issuedAt: now, dueAt: new Date(now.getTime() + dueDays * DAY),
    note, createdBy: adminId,
  });
};
