import { describe, it, expect } from 'vitest';
import {
    allowanceState, isRegisteredAgent, monthBoundaryPassed, planBadgeKind, roleAllowance,
} from '../domain/roleAllowance';

const now = new Date(2026, 5, 15);

describe('isRegisteredAgent', () => {
    it('is true by role, available roles, agent id or licence', () => {
        expect(isRegisteredAgent({})).toBe(false);
        expect(isRegisteredAgent({ role: 'agent' })).toBe(true);
        expect(isRegisteredAgent({ availableRoles: ['private_seller', 'agent'] })).toBe(true);
        expect(isRegisteredAgent({ agentId: 'a' })).toBe(true);
        expect(isRegisteredAgent({ licenseNumber: 'L' })).toBe(true);
    });
});

describe('monthBoundaryPassed', () => {
    it('is true with no reset date, or in another month or year', () => {
        expect(monthBoundaryPassed(undefined, now)).toBe(true);
        expect(monthBoundaryPassed(new Date(2026, 5, 1), now)).toBe(false);
        expect(monthBoundaryPassed(new Date(2026, 4, 30), now)).toBe(true);
        expect(monthBoundaryPassed(new Date(2025, 5, 15), now)).toBe(true);
    });
});

describe('roleAllowance', () => {
    it('counts a pro plan by this month, per role', () => {
        const a = roleAllowance({ subscription: { tier: 'pro', status: 'active', listingsLimit: 20, listingsCreatedThisMonth: 4, monthResetDate: now, agentCount: 3, privateSellerCount: 1 } }, 'agent', now);
        expect(a).toMatchObject({ plan: 'pro', limit: 20, used: 4, roleCount: 3, isPro: true, isMonthlyReset: true });
    });

    it('counts a free plan by live listings', () => {
        expect(roleAllowance({ subscription: { tier: 'free', status: 'active', activeListingsCount: 2, listingsCreatedThisMonth: 9 } }, 'private_seller', now))
            .toMatchObject({ plan: 'free', limit: 3, used: 2, isPro: false, isMonthlyReset: false });
    });

    it('falls back from the plan limit to the product, the tier, then 3', () => {
        const base = { status: 'active', monthResetDate: now };
        expect(roleAllowance({ subscription: { ...base, tier: 'pro', productId: 'pro_monthly' } }, 'agent', now).limit).toBe(20);
        expect(roleAllowance({ subscription: { ...base, tier: 'agency_owner' } }, 'agent', now).limit).toBe(750);
        expect(roleAllowance({ subscription: { ...base, tier: 'mystery' } }, 'agent', now).limit).toBe(3);
    });

    it('treats an expired plan as free, without coupons', () => {
        expect(roleAllowance({ subscription: { tier: 'pro', status: 'expired', listingsLimit: 20, promotionCoupons: { featured: 3 } } }, 'agent', now))
            .toMatchObject({ plan: 'free', limit: 3, isActive: false, isPro: false, featuredCoupons: 0 });
    });

    it('gives yearly plans 14-day coupons, others 7, unless the plan says', () => {
        const yearly = roleAllowance({ subscription: { tier: 'pro_yearly', status: 'active', promotionCoupons: { featured: 1 } } }, 'agent', now);
        expect(yearly).toMatchObject({ featuredDuration: 14, highlightedDuration: 14, totalCoupons: 1 });
        const set = roleAllowance({ subscription: { tier: 'pro', status: 'active', promotionCoupons: { featuredDuration: 3, available: 5 } } }, 'agent', now);
        expect(set).toMatchObject({ featuredDuration: 3, highlightedDuration: 7, totalCoupons: 5 });
    });

    it('reads the legacy pro, then the legacy free record', () => {
        expect(roleAllowance({ proSubscription: { isActive: true, activeListingsCount: 5, agentCount: 2 } }, 'agent', now))
            .toMatchObject({ plan: 'pro', limit: 250, used: 5, roleCount: 2, totalCoupons: 2, featuredDuration: 14 });
        expect(roleAllowance({}, 'agent', now)).toMatchObject({ plan: 'free', limit: 3, used: 0, roleCount: 0, isActive: true });
    });
});

describe('allowanceState', () => {
    const a = roleAllowance({}, 'agent', now);
    it('reports what is left and caps the bar at 100%', () => {
        expect(allowanceState({ ...a, limit: 10, used: 4 })).toEqual({ remaining: 6, isLimitReached: false, percentUsed: 40 });
        expect(allowanceState({ ...a, limit: 3, used: 5 })).toEqual({ remaining: -2, isLimitReached: true, percentUsed: 100 });
        expect(allowanceState({ ...a, plan: 'none', limit: 10, used: 0 }).isLimitReached).toBe(true);
    });
});

describe('planBadgeKind', () => {
    it('maps every plan, any other paid plan to Pro', () => {
        expect(planBadgeKind(undefined)).toBe('free');
        expect(planBadgeKind('PRO_YEARLY')).toBe('pro');
        expect(planBadgeKind('enterprise_monthly')).toBe('enterprise');
        expect(planBadgeKind('none')).toBe('proRequired');
        expect(planBadgeKind('gold')).toBe('pro');
    });
});
