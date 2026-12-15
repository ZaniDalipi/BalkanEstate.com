import type { Agency, Property } from '@/src/shared/types';

/** A member of the agency as `GET /agencies/:id` sends it (agency.agents). */
export interface AgencyMember {
  agentId: string;
  userId?: string;
  _id?: string;
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  avatarOptions?: string;
  gender?: 'male' | 'female' | 'other';
  rating?: number;
  totalSalesValue?: number;
  propertiesSold?: number;
  activeListings?: number;
  licenseNumber?: string;
  city?: string;
  country?: string;
  stats?: {
    totalSalesValue?: number;
    propertiesSold?: number;
    rating?: number;
    activeListings?: number;
  };
}

export type PromotionCouponStatus = 'available' | 'used' | 'expired';

/** One of the agency's monthly listing-promotion codes. */
export interface PromotionCouponCode {
  code: string;
  tier: string;
  status: PromotionCouponStatus;
  validFrom: string;
  validUntil: string;
  used: boolean;
  usedAt?: string;
  usedBy?: { name: string; email: string } | null;
}

export interface PromotionCoupons {
  monthly: number;
  available: number;
  used: number;
  rollover?: number;
  lastRefresh?: Date | string;
  codes?: PromotionCouponCode[];
}

/** The agency's registration codes (agents join with one and get a Pro plan); the page also reads `total`. */
export type AgentCoupons = NonNullable<Agency['agentCoupons']> & { total?: number };
export type AgentCoupon = AgentCoupons['coupons'][number];

/** The agency as the agency page holds it: the API's fields beyond `Agency`. */
export interface AgencyDetail extends Agency {
  /** The public (obfuscated) id the API adds beside `_id`; achievements are changed through it. */
  id?: string;
  /** Storage ids of the uploaded logo and cover, kept so a later upload can replace them. */
  logoPublicId?: string;
  coverImagePublicId?: string;
  coverGradient?: string;
  rating?: number;
  totalReviews?: number;
  views?: number;
  subscriptionPlan?: string;
  promotionCoupons?: PromotionCoupons;
  agentCoupons?: AgentCoupons;
  /** The agency's awards as the agency endpoint embeds them (the achievements endpoint is the source). */
  achievements?: unknown[];
  coverPosition?: ImagePosition;
  logoPosition?: ImagePosition;
}

/** The agency's members as the agency endpoint sends them. */
export const membersOf = (agency: Pick<AgencyDetail, 'agents'>): AgencyMember[] =>
  (agency.agents ?? []) as AgencyMember[];

/** A listing on the agency page (the API may send `_id` as well as `id`). */
export type AgencyProperty = Property & { _id?: string };

/** What `GET /agencies/:id` sends for the agency page. */
export interface AgencyPageData {
  agency: AgencyDetail;
  properties: AgencyProperty[];
}

export interface ImagePosition {
  x: number;
  y: number;
}

export type ImageKind = 'cover' | 'logo';
