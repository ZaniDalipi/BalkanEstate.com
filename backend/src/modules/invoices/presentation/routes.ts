import { Router } from 'express';
import { logAdminAction } from '../../../middleware/adminAuth';
import { getFreeCodes, postFreeCode, postSendFreeCode } from './freeCodeController';
import { getInvoicePdf, getInvoices, getSeller, postCancelInvoice, postInvoice, postInvoicePaid, postRefundInvoice, postSendInvoice, putSeller } from './invoiceController';

/** Part of /api/admin: the router there checks who may come in. */
export const invoiceAdminRouter = Router();
invoiceAdminRouter.get('/invoices', logAdminAction('VIEW_INVOICES'), getInvoices);
invoiceAdminRouter.post('/invoices', logAdminAction('CREATE_INVOICE'), postInvoice);
invoiceAdminRouter.get('/invoices/seller', logAdminAction('VIEW_INVOICE_SELLER'), getSeller);
invoiceAdminRouter.put('/invoices/seller', logAdminAction('CHANGE_INVOICE_SELLER'), putSeller);
invoiceAdminRouter.get('/invoices/free-codes', logAdminAction('VIEW_FREE_CODES'), getFreeCodes);
invoiceAdminRouter.post('/invoices/free-codes', logAdminAction('CREATE_FREE_CODE'), postFreeCode);
invoiceAdminRouter.post('/invoices/free-codes/:id/send', logAdminAction('SEND_FREE_CODE'), postSendFreeCode);
invoiceAdminRouter.get('/invoices/:id/pdf', logAdminAction('DOWNLOAD_INVOICE'), getInvoicePdf);
invoiceAdminRouter.post('/invoices/:id/paid', logAdminAction('MARK_INVOICE_PAID'), postInvoicePaid);
invoiceAdminRouter.post('/invoices/:id/send', logAdminAction('SEND_INVOICE'), postSendInvoice);
invoiceAdminRouter.post('/invoices/:id/cancel', logAdminAction('CANCEL_INVOICE'), postCancelInvoice);
invoiceAdminRouter.post('/invoices/:id/refund', logAdminAction('REFUND_INVOICE'), postRefundInvoice);
