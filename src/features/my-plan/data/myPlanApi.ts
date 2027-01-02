import { apiRequest } from '@/src/shared/api';
import type { Hiding, MyPlan } from '../domain/plan';
import type { StartedPlan } from '../domain/planCode';
import type { RefundOffer } from '../domain/refundOffer';

export const getMyPlan = async (): Promise<MyPlan> => (await apiRequest<{ data: MyPlan }>('/my-plan', { requiresAuth: true })).data;

export const keepListings = async (listingIds: string[]): Promise<Hiding | null> =>
  (await apiRequest<{ data: Hiding | null }>('/my-plan/keep-listings', { method: 'PUT', body: { listingIds }, requiresAuth: true })).data;

/** An agent code from an agency gives an agent plan. */
export const enterAgentCode = async (couponCode: string): Promise<{ message: string }> =>
  apiRequest<{ message: string }>('/agencies/coupons/redeem', { method: 'POST', body: { couponCode }, requiresAuth: true });

/** Starts the plan a code is for; the server knows which one. */
export const redeemPlanCode = async (discountCode: string): Promise<StartedPlan> =>
  (await apiRequest<{ subscription: StartedPlan }>('/payments/redeem-code', { method: 'POST', body: { discountCode }, requiresAuth: true })).subscription;

export const getRefundOffer = async (): Promise<RefundOffer> => (await apiRequest<{ data: RefundOffer }>('/payments/refund', { requiresAuth: true })).data;
export const requestRefund = async (note: string): Promise<RefundOffer> =>
  (await apiRequest<{ data: RefundOffer }>('/payments/refund-request', { method: 'POST', body: note ? { note } : {}, requiresAuth: true })).data;
