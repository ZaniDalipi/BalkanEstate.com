/**
 * What each listing role may still post: the plan, its allowance, what is
 * used, and the promotion coupons — from the unified subscription, else the
 * legacy Pro or free records.
 */
import { LISTING_LIMITS, PLAN_LISTING_LIMITS } from '@/shared/utils/subscriptionHelpers';

export type ListingRole = 'private_seller' | 'agent';

interface Coupons {
    featured?: number;
    highlighted?: number;
    available?: number;
    used?: number;
    featuredDuration?: number;
    highlightedDuration?: number;
}

/** The parts of a user the allowance is read from. */
export interface RoleAllowanceUser {
    role?: string;
    availableRoles?: readonly string[];
    agentId?: string;
    licenseNumber?: string;
    subscription?: {
        tier?: string;
        status?: string;
        productId?: string;
        listingsLimit?: number;
        activeListingsCount?: number;
        privateSellerCount?: number;
        agentCount?: number;
        listingsCreatedThisMonth?: number;
        monthResetDate?: Date | string;
        promotionCoupons?: Coupons;
    };
    proSubscription?: {
        isActive?: boolean;
        plan?: string;
        totalListingsLimit?: number;
        activeListingsCount?: number;
        privateSellerCount?: number;
        agentCount?: number;
        promotionCoupons?: { usedHighlightCoupons?: number };
    };
    freeSubscription?: { listingsLimit?: number; activeListingsCount?: number };
}

export interface RoleAllowance {
    plan: string;
    limit: number;
    used: number;
    roleCount: number;
    isActive: boolean;
    isPro: boolean;
    /** Only Pro/agency counts per calendar month; the free cap never resets. */
    isMonthlyReset?: boolean;
    featuredCoupons: number;
    highlightedCoupons: number;
    totalCoupons: number;
    usedCoupons: number;
    featuredDuration: number;
    highlightedDuration: number;
}

const FREE_LIMIT = 3;

/**
 * Statuses the backend only returns while the plan still runs: a cancelled
 * plan that has run out comes back as 'expired'.
 */
const ACTIVE_STATUSES = ['active', 'trial', 'grace', 'canceled', 'pending_cancellation'];
const PRO_TIERS = ['pro', 'agency_owner', 'agency_agent'];

/** Is the user registered as an agent (and so may post as one)? */
export const isRegisteredAgent = (user: RoleAllowanceUser): boolean =>
    !!user.availableRoles?.includes('agent') ||
    user.role === 'agent' ||
    !!user.agentId ||
    !!user.licenseNumber;

/** Has the calendar month changed since the counter was last reset (or was it never)? */
export const monthBoundaryPassed = (lastResetDate: Date | string | undefined, now: Date): boolean => {
    if (!lastResetDate) return true;
    const last = new Date(lastResetDate);
    return now.getMonth() !== last.getMonth() || now.getFullYear() !== last.getFullYear();
};

const fromSubscription = (sub: NonNullable<RoleAllowanceUser['subscription']>, role: ListingRole, now: Date): RoleAllowance => {
    const tier = sub.tier || 'free';
    const isActive = ACTIVE_STATUSES.includes(sub.status || '') && sub.status !== 'expired';
    const isPro = isActive && (PRO_TIERS.includes(tier) || (tier !== 'free' && tier !== 'buyer'));

    // MONTHLY MODEL: X listings per month, the counter resets at the calendar month boundary.
    const productId = sub.productId as keyof typeof PLAN_LISTING_LIMITS | undefined;
    const limit = isActive
        ? sub.listingsLimit || (productId && PLAN_LISTING_LIMITS[productId]) || LISTING_LIMITS[tier as keyof typeof LISTING_LIMITS] || FREE_LIMIT
        : FREE_LIMIT;
    const createdThisMonth = monthBoundaryPassed(sub.monthResetDate, now) ? 0 : (sub.listingsCreatedThisMonth || 0);

    // The backend caps Pro/agency by listings created this month and free
    // users by listings currently live (they have no monthly counter, so it
    // would always read 0 and hide a reached limit).
    const used = isPro ? createdThisMonth : (sub.activeListingsCount || 0);
    const roleCount = role === 'agent' ? (sub.agentCount || 0) : (sub.privateSellerCount || 0);

    const coupons: Coupons = isActive ? (sub.promotionCoupons || {}) : {};
    const featuredCoupons = coupons.featured || 0;
    const highlightedCoupons = coupons.highlighted || 0;
    const yearlyDays = tier.includes('yearly') ? 14 : 7;

    return {
        plan: isActive ? tier : 'free',
        limit,
        used,
        roleCount,
        isActive,
        isPro,
        isMonthlyReset: isPro,
        featuredCoupons,
        highlightedCoupons,
        totalCoupons: coupons.available ?? (featuredCoupons + highlightedCoupons),
        usedCoupons: coupons.used || 0,
        featuredDuration: coupons.featuredDuration || yearlyDays,
        highlightedDuration: coupons.highlightedDuration || yearlyDays,
    };
};

/** What the user may still post as this role. */
export const roleAllowance = (user: RoleAllowanceUser, role: ListingRole, now: Date = new Date()): RoleAllowance => {
    if (user.subscription) return fromSubscription(user.subscription, role, now);

    // Legacy Pro subscription
    const legacy = user.proSubscription;
    if (legacy?.isActive) {
        return {
            plan: legacy.plan || 'pro',
            limit: legacy.totalListingsLimit || 250, // Pro yearly default
            used: legacy.activeListingsCount || 0,
            roleCount: role === 'agent' ? (legacy.agentCount || 0) : (legacy.privateSellerCount || 0),
            isActive: true,
            isPro: true,
            featuredCoupons: 1,
            highlightedCoupons: 1,
            totalCoupons: 2,
            usedCoupons: legacy.promotionCoupons?.usedHighlightCoupons || 0,
            featuredDuration: 14,
            highlightedDuration: 14,
        };
    }

    // Legacy free subscription
    const free = user.freeSubscription;
    return {
        plan: 'free',
        limit: free?.listingsLimit || FREE_LIMIT,
        used: free?.activeListingsCount || 0,
        roleCount: 0,
        isActive: true,
        isPro: false,
        featuredCoupons: 0,
        highlightedCoupons: 0,
        totalCoupons: 0,
        usedCoupons: 0,
        featuredDuration: 0,
        highlightedDuration: 0,
    };
};

/** How much is left, and whether the role is blocked ('none' means Pro is required). */
export const allowanceState = (a: RoleAllowance): { remaining: number; isLimitReached: boolean; percentUsed: number } => ({
    remaining: a.limit - a.used,
    isLimitReached: a.plan === 'none' || a.used >= a.limit,
    percentUsed: Math.min((a.used / a.limit) * 100, 100),
});

export type PlanBadgeKind = 'trial' | 'pro' | 'enterprise' | 'agencyOwner' | 'agencyAgent' | 'buyer' | 'free' | 'proRequired';

/** Which badge a plan shows; any other paid plan shows as Pro. */
export const planBadgeKind = (plan: string | undefined): PlanBadgeKind => {
    const normalized = plan?.toLowerCase() || 'free';
    switch (normalized) {
        case 'trial': return 'trial';
        case 'pro': case 'pro_monthly': case 'pro_yearly': return 'pro';
        case 'enterprise': case 'enterprise_monthly': case 'enterprise_yearly': return 'enterprise';
        case 'agency_owner': return 'agencyOwner';
        case 'agency_agent': return 'agencyAgent';
        case 'buyer': return 'buyer';
        case 'free': return 'free';
        case 'none': return 'proRequired';
        default: return 'pro';
    }
};
