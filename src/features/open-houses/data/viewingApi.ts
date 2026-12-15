import { apiRequest } from '@/src/infrastructure/api';
import { NO_VIEWING_COUNTS, type SellerViewings, type ViewingAnswer, type ViewingStatusFilter } from '../domain/viewingRequest';

/** The latest fifty viewing requests for the signed-in seller's properties, optionally of one status. */
export const getSellerViewings = async (status: ViewingStatusFilter): Promise<SellerViewings> => {
  const params = new URLSearchParams({ limit: '50' });
  if (status !== 'all') params.set('status', status);
  const data = await apiRequest<Partial<SellerViewings>>(`/viewings/seller?${params}`, { requiresAuth: true });
  return { viewings: data.viewings || [], counts: data.counts || NO_VIEWING_COUNTS };
};

export const updateViewingStatus = async (id: string, status: ViewingAnswer, cancelReason?: string): Promise<void> => {
  await apiRequest(`/viewings/${id}/status`, { method: 'PATCH', body: { status, cancelReason }, requiresAuth: true });
};
