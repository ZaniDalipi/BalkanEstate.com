import type { Request } from 'express';
import type { IUser } from '../../../models/User';
import { AppError, handle } from '../../../shared/http';
import { integer, objectId, oneOf, optional, readFields, text } from '../../../shared/validation';
import { createInvoice } from '../application/createInvoice';
import { cancelInvoice, markPaid, refundInvoice } from '../application/invoiceDesk';
import { listInvoices, viewInvoice } from '../application/listInvoices';
import { saveSellerDetails, sellerDetails } from '../application/seller';
import { documentOf, findInvoice, mailInvoice } from '../application/sendInvoice';
import { INVOICE_STATUSES } from '../domain/invoice';
import { newInvoiceShape, paidShape, refundShape, sellerShape } from '../domain/invoiceInput';
import { invoicePdf } from '../infrastructure/invoicePdf';
import type { IInvoice } from '../infrastructure/models/Invoice';
import type { Mailed } from '../infrastructure/planMail';

/** Mounted under /api/admin/invoices, which needs `billing.read` or `billing.manage`. */

export const adminOf = (req: Request): string => String((req.user as IUser)._id);
export const idOf = (req: Request): string => readFields(req.params, { id: objectId() }).id;

/** The invoice as it is now. Only `/send` emails anything; an email that failed undoes nothing. */
const answer = async (invoice: IInvoice, mailed: Mailed = 'not_asked') => ({ invoice: await viewInvoice(invoice), mailed });

export const getInvoices = handle(async (req, res) => {
  res.json(await listInvoices(readFields(req.query, {
    status: optional(oneOf(INVOICE_STATUSES)), search: optional(text({ max: 100 })), page: optional(integer({ min: 1, max: 100_000 })),
  })));
}, 'Error loading invoices');

export const postInvoice = handle(async (req, res) => {
  const { productId, amount, dueDays, note, paidOn, paymentReference, ...customer } = readFields(req.body, newInvoiceShape(new Date()));
  const adminId = adminOf(req);
  const created = await createInvoice({ customer, productId, amount, dueDays, note, adminId });
  const invoice = paidOn ? await markPaid(String(created._id), { paidOn, paymentReference, adminId }) : created;
  res.status(201).json(await answer(invoice));
}, 'Error creating the invoice');

export const postInvoicePaid = handle(async (req, res) => {
  res.json(await answer(await markPaid(idOf(req), { ...readFields(req.body, paidShape(new Date())), adminId: adminOf(req) })));
}, 'Error saving the payment');

export const postSendInvoice = handle(async (req, res) => {
  const invoice = await findInvoice(idOf(req));
  const mailed = await mailInvoice(invoice);
  res.json(await answer(invoice, mailed));
}, 'Error sending the invoice');

export const postCancelInvoice = handle(async (req, res) => { res.json(await answer(await cancelInvoice(idOf(req)))); }, 'Error cancelling the invoice');

export const postRefundInvoice = handle(async (req, res) => {
  res.json(await answer(await refundInvoice(idOf(req), readFields(req.body, refundShape(new Date())))));
}, 'Error saving the refund');

export const getInvoicePdf = handle(async (req, res) => {
  const { document = 'invoice' } = readFields(req.query, { document: optional(oneOf(['invoice', 'credit-note'])) });
  const invoice = await findInvoice(idOf(req));
  if (document === 'credit-note' && !invoice.refund) throw AppError.notFound('This invoice has no credit note');
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${documentOf(invoice, document)}"`, 'Cache-Control': 'private, no-store' });
  res.send(await invoicePdf(invoice, document));
}, 'Error writing the PDF');

export const getSeller = handle(async (_req, res) => { res.json({ seller: await sellerDetails() }); }, 'Error loading the company details');
export const putSeller = handle(async (req, res) => { res.json({ seller: await saveSellerDetails(readFields(req.body, sellerShape)) }); }, 'Error saving the company details');
