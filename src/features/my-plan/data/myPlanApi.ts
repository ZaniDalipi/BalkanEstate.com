import { apiRequest } from '@/src/shared/api';
import type { Hiding, MyPlan } from '../domain/plan';

export const getMyPlan = async (): Promise<MyPlan> => (await apiRequest<{ data: MyPlan }>('/my-plan', { requiresAuth: true })).data;

export const keepListings = async (listingIds: string[]): Promise<Hiding | null> =>
  (await apiRequest<{ data: Hiding | null }>('/my-plan/keep-listings', { method: 'PUT', body: { listingIds }, requiresAuth: true })).data;

/** Asks the BalkanEstate team for a higher number of listings this year. */
export const requestMoreListings = async (message: string): Promise<void> => {
  await apiRequest('/subscriptions/request-more-listings', { method: 'POST', body: { message }, requiresAuth: true });
};

/** An agent code from an agency gives an agent plan. */
export const enterAgentCode = async (couponCode: string): Promise<{ message: string }> =>
  apiRequest<{ message: string }>('/agencies/coupons/redeem', { method: 'POST', body: { couponCode }, requiresAuth: true });
