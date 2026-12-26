import { apiRequest } from '@/src/shared/api';

export type ViewingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

/** A visit somebody asked for, as the visitor sees it. */
export interface MyViewing {
  id: string;
  /** Null once the listing is gone. */
  property: { _id: string; title?: string; propertyType?: string; city?: string; country?: string; address?: string; imageUrl?: string } | null;
  sellerName?: string;
  date: string;
  timeSlot: string;
  status: ViewingStatus;
  cancelReason?: string;
  message?: string;
  createdAt: string;
}

export const getMyViewings = async (): Promise<MyViewing[]> =>
  (await apiRequest<{ viewings: MyViewing[] }>('/viewings/mine', { requiresAuth: true })).viewings;
