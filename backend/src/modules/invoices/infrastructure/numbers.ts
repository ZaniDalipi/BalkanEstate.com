import { invoiceNumber } from '../domain/invoice';
import { InvoiceCounter } from './models/Invoice';

/** One step in the database, so two invoices at the same moment never get the same number. */
export const nextInvoiceNumber = async (now: Date): Promise<string> => {
  const year = now.getUTCFullYear();
  const { last } = await InvoiceCounter.findOneAndUpdate({ _id: String(year) }, { $inc: { last: 1 } }, { upsert: true, new: true }).orFail();
  return invoiceNumber(year, last);
};
