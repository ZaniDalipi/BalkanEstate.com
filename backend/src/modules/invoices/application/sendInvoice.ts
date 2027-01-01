import { AppError } from '../../../shared/http';
import { creditNoteNumber, type DocumentKind } from '../domain/invoice';
import { day, invoicePdf, money } from '../infrastructure/invoicePdf';
import Invoice, { type IInvoice } from '../infrastructure/models/Invoice';
import { markCodeSent } from '../infrastructure/planCodes';
import { sendPlanMail, type Mailed, type PlanMail } from '../infrastructure/planMail';

type Text = Pick<PlanMail, 'subject' | 'lines' | 'code'>;

const textFor = (invoice: IInvoice): Text => {
  const { number, customer, planName, currency, status, refund, seller } = invoice;
  const hello = `Hello ${customer.name},`;
  const total = money(invoice.amountMinor, currency);
  if (status === 'refunded' && refund) {
    return { subject: `Your refund for invoice ${number}`, lines: [hello, `We refund ${money(refund.amountMinor, currency)} for ${planName} to the bank account you paid from. It usually arrives within 5 to 10 business days.`, 'The credit note is attached.'] };
  }
  if (status === 'paid') {
    return { subject: `We received your payment: invoice ${number}`, code: invoice.code, lines: [hello, `Thank you, we received ${total} for ${planName}. Your invoice is attached.`, 'Start your plan with the code below. It begins on the day you use the code.'] };
  }
  return {
    subject: `Invoice ${number} from ${seller.companyName}`,
    lines: [hello, `Here is your invoice for ${planName}: ${total}, to be paid by ${day(invoice.dueAt)}.`, `Please transfer the amount with ${number} as the reference. The bank details are in the attached invoice.`, 'When the money has arrived, we send you the code that starts your plan.'],
  };
};

export const documentOf = (invoice: IInvoice, kind: DocumentKind): string =>
  `${kind === 'invoice' ? `invoice-${invoice.number}` : `credit-note-${creditNoteNumber(invoice.number)}`}.pdf`;

export const findInvoice = async (id: string): Promise<IInvoice> => {
  const invoice = await Invoice.findById(id);
  if (!invoice) throw AppError.notFound('Invoice not found');
  return invoice;
};

/** Sends what the customer needs now: the invoice to pay, the paid one with the code, or the credit note. */
export const mailInvoice = async (invoice: IInvoice, message?: string): Promise<Mailed> => {
  if (invoice.status === 'cancelled') throw AppError.conflict('INVOICE_STATE', 'A cancelled invoice is not sent');
  const kind: DocumentKind = invoice.status === 'refunded' ? 'credit-note' : 'invoice';
  const mailed = await sendPlanMail({
    ...textFor(invoice), to: invoice.customer.email, message, attachment: { filename: documentOf(invoice, kind), content: await invoicePdf(invoice, kind) },
  });
  if (mailed === 'sent') {
    const now = new Date();
    invoice.sentAt = now;
    await Invoice.updateOne({ _id: invoice._id }, { $set: { sentAt: now } });
    if (invoice.status === 'paid' && invoice.code) await markCodeSent(invoice.code, now);
  }
  return mailed;
};
