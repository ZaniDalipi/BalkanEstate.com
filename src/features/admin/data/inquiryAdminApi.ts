/** Admin › Inquiries: the inbox, its counts, status, notes, removal and bulk status. */
import { apiRequest } from '@/src/infrastructure/api';
import type { Inquiry, InquiryStats } from '../domain/adminInquiry';

export const getInquiryPage = (params: URLSearchParams) =>
  apiRequest<{ inquiries?: Inquiry[]; pagination?: { totalPages?: number; totalItems?: number } }>(
    `/admin/inquiries?${params}`,
    { requiresAuth: true }
  );

export const getInquiryStats = () =>
  apiRequest<InquiryStats>(`/admin/inquiries/stats`, { requiresAuth: true });

export const updateInquiry = (id: string, body: { status: string } | { adminNotes: string }) =>
  apiRequest(`/admin/inquiries/${id}`, { method: 'PATCH', body, requiresAuth: true });

export const deleteInquiry = (id: string) =>
  apiRequest(`/admin/inquiries/${id}`, { method: 'DELETE', requiresAuth: true });

export const setInquiriesStatus = (inquiryIds: string[], status: string) =>
  apiRequest<{ message: string }>(`/admin/inquiries/bulk-status`, {
    method: 'PATCH',
    body: { inquiryIds, status },
    requiresAuth: true,
  });
