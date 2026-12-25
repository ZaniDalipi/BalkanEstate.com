// User domain types

import type { TestimonialDTO } from '@/backend/src/contracts/agent';
import type {
  AuthProvider, LegacySubscriptionStatus, SubscriptionStatus, SubscriptionTier, UserRoleValue,
} from '@/backend/src/contracts/user';

export enum UserRole {
  BUYER = 'buyer',
  PRIVATE_SELLER = 'private_seller',
  AGENT = 'agent',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

/**
 * Compile-time check: the enum's values are exactly the API contract's roles
 * (`USER_ROLES`); a role added on one side only fails the type-check here.
 */
type RoleDrift = Exclude<UserRoleValue, `${UserRole}`> | Exclude<`${UserRole}`, UserRoleValue>;
const rolesMatchContract: [RoleDrift] extends [never] ? true : RoleDrift = true;
void rolesMatchContract;

/** A client's review of an agent, as the API sends it (its contract). */
export type Testimonial = TestimonialDTO;

// The tiers and statuses are the API contract's (the User schema's lists).
export type { SubscriptionTier, SubscriptionStatus };
export type SubscriptionPlan = 'free' | 'pro_monthly' | 'pro_yearly' | 'enterprise_yearly';

export interface PromotionCoupons {
  monthly: number;           // Monthly allocation (0, 3, 5)
  available: number;         // Currently available total
  used: number;              // Used this month
  featured?: number;          // Featured coupons available
  highlighted?: number;       // Highlighted coupons available
  premium?: number;           // Premium placement coupons available
  featuredDuration?: number;  // Days per featured coupon (7 or 14)
  highlightedDuration?: number; // Days per highlighted coupon (7 or 14)
  premiumDuration?: number;   // Days per premium coupon (7 or 14)
  /** Coupons carried over from last month. */
  rollover?: number;
  lastRefresh?: Date | string;
}

export interface UserSubscription {
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  /** A SubscriptionPlan, or an older plan name the API may still send. */
  plan?: string;
  productId?: string;

  // Listing management
  listingsLimit: number;
  activeListingsCount: number;
  privateSellerCount: number;
  agentCount: number;

  // Monthly reset tracking (for pro/agency monthly model)
  listingsCreatedThisMonth?: number; // Counter resets at calendar month boundary
  monthResetDate?: Date | string; // When the counter was last reset

  // Promotion coupons
  promotionCoupons?: PromotionCoupons;

  // Agency reference (for agency_agent tier)
  agencyId?: string;

  // Buyer-specific
  savedSearchesLimit?: number;

  // Billing
  totalPaid?: number;
  autoRenew?: boolean;

  // Dates
  expiresAt?: Date | string;
  startedAt?: Date | string;

  // Coupon source (for agency_agent)
  couponCode?: string;
  couponExpiresAt?: Date | string;
}

export interface ProSubscription {
  isActive: boolean;
  plan: 'pro_monthly' | 'pro_yearly';
  expiresAt?: Date | string;
  startedAt?: Date | string;
  totalListingsLimit: number;
  activeListingsCount: number;
  privateSellerCount: number;
  agentCount: number;
  promotionCoupons?: {
    highlightCoupons: number;
    usedHighlightCoupons: number;
  };
}

export interface FreeSubscription {
  activeListingsCount: number;
  listingsLimit: number;
}

export interface MarketStats {
  avgDaysOnMarket?: number;
  priceGrowthYoY?: number;
  activityLevel?: string;
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  avatarUrl?: string;
  avatarOptions?: string; // JSON string of DiceBear avatar customization options
  gender?: 'male' | 'female' | 'other';
  phone: string;
  role: UserRole;
  provider?: AuthProvider;
  hasPassword?: boolean;
  isEmailVerified?: boolean;
  city?: string;
  country?: string;
  address?: string;
  lat?: number;
  lng?: number;
  agencyName?: string;
  agentId?: string;
  /** null right after leaving an agency. */
  agencyId?: string | null;
  licenseNumber?: string;
  licenseVerified?: boolean;
  /** ISO date, as the API sends it. */
  licenseVerificationDate?: string;
  listingsCount?: number;
  totalListingsCreated?: number;
  testimonials?: Testimonial[];
  isSubscribed: boolean;
  publicKey?: string;
  // Legacy subscription fields
  subscriptionPlan?: string;
  subscriptionProductName?: string;
  subscriptionStatus?: LegacySubscriptionStatus;
  subscriptionExpiresAt?: string | Date;
  subscriptionStartedAt?: string | Date;
  subscriptionRenewalDate?: string | Date;
  subscriptionSource?: 'google' | 'apple' | 'stripe' | 'web';
  subscriptionPrice?: number;
  subscriptionAutoRenewing?: boolean;
  subscriptionCurrency?: string;
  marketStats?: MarketStats;
  // Agent-related fields (populated when user is an agent)
  languages?: string[];
  specializations?: string[];
  serviceAreas?: string[];
  yearsOfExperience?: number;
  isEnterpriseTier?: boolean;
  // Dual-Role System fields
  availableRoles?: UserRole[];
  activeRole?: UserRole;
  primaryRole?: UserRole;
  // Unified subscriptions
  proSubscription?: ProSubscription;
  freeSubscription?: FreeSubscription;
  subscription?: UserSubscription;
}

export interface LoginHistoryEntry {
  timestamp: Date;
  success: boolean;
  ipAddress?: string;
  userAgent?: string;
  deviceInfo?: string;
  location?: string;
  failureReason?: string;
}
