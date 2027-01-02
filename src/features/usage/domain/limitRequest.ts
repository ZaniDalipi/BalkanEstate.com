import type { LimitName } from './usage';

/** A request for more, as staff see it. */
export const REQUEST_STATUSES = ['open', 'granted', 'declined'] as const;
export type RequestStatus = typeof REQUEST_STATUSES[number];
export const COUPON_TIERS = ['highlight', 'premium', 'featured'] as const;
export type CouponTier = typeof COUPON_TIERS[number];

export interface LimitRequest {
  id: string;
  name: LimitName;
  status: RequestStatus;
  askedAt: string;
  wanted?: number;
  message?: string;
  person: { id: string; name: string; email: string; plan: string | null } | null;
  agency?: string;
  now: { allowed: number; used: number; renewsAt: string | null } | null;
  granted?: number;
  reason?: string;
  decidedAt?: string;
}
