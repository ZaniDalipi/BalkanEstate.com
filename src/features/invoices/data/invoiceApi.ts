import { apiRequest, blobRequest } from '@/src/shared/api';
import type { FreeCode, Invoice, InvoiceFilter, Mailed, Page, Seller } from '../domain/invoice';

const ROOT = '/admin/invoices';
const at = (id: string, step: string): string => `${ROOT}/${encodeURIComponent(id)}/${step}`;
const post = <T>(path: string, body: object = {}) => apiRequest<T>(path, { method: 'POST', body, requiresAuth: true });

export type Body = Record<string, string | number | boolean>;
export interface InvoiceAnswer { invoice: Invoice; mailed: Mailed }
export interface FreeCodeAnswer { code: FreeCode; mailed: Mailed }
export type InvoiceStep = 'paid' | 'send' | 'cancel' | 'refund';
export type InvoiceDocument = 'invoice' | 'credit-note';

export const listInvoices = ({ status, search, page }: InvoiceFilter) => {
  const query = new URLSearchParams({ page: String(page), ...(status ? { status } : {}), ...(search ? { search } : {}) });
  return apiRequest<Page<Invoice>>(`${ROOT}?${query}`, { requiresAuth: true });
};
export const createInvoice = (body: Body) => post<InvoiceAnswer>(ROOT, body);
export const changeInvoice = (id: string, step: InvoiceStep, body?: Body) => post<InvoiceAnswer>(at(id, step), body);
export const getInvoicePdf = async (id: string, document: InvoiceDocument): Promise<Blob> =>
  (await blobRequest(`${at(id, 'pdf')}?document=${document}`, { method: 'GET' })).blob;

export const getSeller = async () => (await apiRequest<{ seller: Seller | null }>(`${ROOT}/seller`, { requiresAuth: true })).seller;
export const saveSeller = async (body: Body) => (await apiRequest<{ seller: Seller }>(`${ROOT}/seller`, { method: 'PUT', body, requiresAuth: true })).seller;

export const listFreeCodes = (page: number) => apiRequest<Page<FreeCode>>(`${ROOT}/free-codes?page=${page}`, { requiresAuth: true });
export const createFreeCode = (body: Body) => post<FreeCodeAnswer>(`${ROOT}/free-codes`, body);
export const sendFreeCode = (id: string) => post<FreeCodeAnswer>(`${ROOT}/free-codes/${encodeURIComponent(id)}/send`);
