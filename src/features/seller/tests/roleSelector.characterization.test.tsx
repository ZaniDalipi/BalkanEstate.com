/**
 * Characterization of `RoleSelector` before it is split, for what
 * src/tests/RoleSelector.test.tsx does not pin: who sees the agent card,
 * expired plans, the month boundary, "Pro required", coupons, the progress
 * colours, the badges for every plan, and selecting.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import type { User } from '@/src/shared/types/models';

const translation = {
    t: (key: string, a?: unknown) => {
        if (typeof a === 'string') return a;
        if (a && typeof a === 'object') {
            const o = a as Record<string, unknown>;
            return `${key}${'count' in o ? `#${o.count}` : ''}${'role' in o ? `@${o.role}` : ''}`;
        }
        return key;
    },
    i18n: { language: 'en', changeLanguage: vi.fn() },
};
vi.mock('react-i18next', () => ({
    useTranslation: () => translation,
    Trans: ({ children }: { children?: React.ReactNode }) => children,
    initReactI18next: { type: '3rdParty', init: vi.fn() },
}));
const nav = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: nav.navigate }));

const { default: RoleSelector } = await import('@/src/features/seller/presentation/components/RoleSelector');

const now = new Date();
const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15);
type Sub = NonNullable<User['subscription']>;
const userWith = (sub: Partial<Sub> | null, extra: Partial<User> = {}): User => ({
    id: 'u1', email: 'u@test', name: 'U', role: 'private_seller',
    ...(sub ? { subscription: { tier: 'free', status: 'active', ...sub } as Sub } : {}),
    ...extra,
} as User);

const show = (user: User, selectedRole = 'private_seller', onRoleSelect = vi.fn()) => {
    const view = render(
        <RoleSelector currentUser={user} selectedRole={selectedRole as never} onRoleSelect={onRoleSelect} />,
    );
    const cards = screen.getAllByRole('button').filter((b) => b.querySelector('h4'));
    return { ...view, cards, onRoleSelect };
};
const card = (cards: HTMLElement[], label: string) => cards.find((c) => c.querySelector('h4')?.textContent === label)!;

beforeEach(() => nav.navigate.mockReset());

describe('who can post as what', () => {
    it('a plain seller sees one card and the "become an agent" note', () => {
        const { cards } = show(userWith({ tier: 'free' }));
        expect(cards.map((c) => c.querySelector('h4')!.textContent)).toEqual(['seller:roleSelector.privateSeller']);
        expect(screen.getByText('Want to post as an agent?')).toBeTruthy();
    });

    it.each([
        ['availableRoles', { availableRoles: ['agent'] }],
        ['role', { role: 'agent' }],
        ['agentId', { agentId: 'a1' }],
        ['licenseNumber', { licenseNumber: 'L-1' }],
    ])('an agent by %s sees both cards and no note', (_why, extra) => {
        const { cards, container } = show(userWith({ tier: 'free' }, extra as Partial<User>));
        expect(cards).toHaveLength(2);
        expect(container.querySelector('.sm\\:grid-cols-2')).toBeTruthy();
        expect(screen.queryByText('Want to post as an agent?')).toBeNull();
    });

    it('shows the agency under the agent card', () => {
        const { cards } = show(userWith({ tier: 'free' }, { agentId: 'a', agencyName: 'Top Homes' }));
        expect(within(card(cards, 'seller:roleSelector.agent')).getByText('Top Homes')).toBeTruthy();
    });

    it('selects a role and marks the selected one', () => {
        const onRoleSelect = vi.fn();
        const { cards } = show(userWith({ tier: 'free', activeListingsCount: 0 }, { agentId: 'a' }), 'agent', onRoleSelect);
        expect(card(cards, 'seller:roleSelector.agent').querySelector('svg.text-blue-600')).toBeTruthy();
        expect(card(cards, 'seller:roleSelector.privateSeller').querySelector('svg.text-blue-600')).toBeNull();
        fireEvent.click(card(cards, 'seller:roleSelector.privateSeller'));
        expect(onRoleSelect).toHaveBeenCalledWith('private_seller');
    });
});

describe('allowance', () => {
    it('a free plan counts live listings against 3, with no monthly wording', () => {
        const { cards } = show(userWith({ tier: 'free', activeListingsCount: 1, listingsCreatedThisMonth: 9 }));
        const c = card(cards, 'seller:roleSelector.privateSeller');
        expect(c.textContent).toContain('seller:roleSelector.listings');
        expect(c.textContent).toMatch(/1\s*\/\s*3/);
        expect(c.textContent).toContain('seller:roleSelector.remainingListings#2');
        expect(c.querySelector('.bg-amber-500')).toBeTruthy();
    });

    it('a pro plan counts this month and resets at the month boundary', () => {
        const a = show(userWith({ tier: 'pro', listingsLimit: 20, listingsCreatedThisMonth: 4, monthResetDate: now }));
        const c = card(a.cards, 'seller:roleSelector.privateSeller');
        expect(c.textContent).toContain('This month');
        expect(c.textContent).toMatch(/4\s*\/\s*20/);
        expect(c.textContent).toContain('seller:roleSelector.monthlyAvailable#16');
        expect(c.querySelector('.bg-emerald-500')).toBeTruthy();
        a.unmount();
        const b = show(userWith({ tier: 'pro', listingsLimit: 20, listingsCreatedThisMonth: 4, monthResetDate: lastMonth }));
        expect(card(b.cards, 'seller:roleSelector.privateSeller').textContent).toMatch(/0\s*\/\s*20/);
    });

    it('takes the plan allowance from the product, then the tier', () => {
        const a = show(userWith({ tier: 'pro', productId: 'pro_monthly', listingsCreatedThisMonth: 0, monthResetDate: now } as Partial<Sub>));
        expect(card(a.cards, 'seller:roleSelector.privateSeller').textContent).toMatch(/0\s*\/\s*20(?!\d)/);
        a.unmount();
        const b = show(userWith({ tier: 'pro', listingsCreatedThisMonth: 0, monthResetDate: now }));
        expect(card(b.cards, 'seller:roleSelector.privateSeller').textContent).toMatch(/0\s*\/\s*250(?!\d)/);
    });

    it('treats an expired plan as free', () => {
        const { cards } = show(userWith({ tier: 'pro', status: 'expired', listingsLimit: 20, activeListingsCount: 1 }));
        const c = card(cards, 'seller:roleSelector.privateSeller');
        expect(c.textContent).toContain('seller:roleSelector.badges.free');
        expect(c.textContent).toMatch(/1\s*\/\s*3/);
    });

    it('counts a cancelled plan that has not run out as active', () => {
        const { cards } = show(userWith({ tier: 'pro', status: 'canceled', listingsLimit: 20, listingsCreatedThisMonth: 1, monthResetDate: now }));
        expect(card(cards, 'seller:roleSelector.privateSeller').textContent).toMatch(/1\s*\/\s*20/);
    });

    it('disables a role at its limit, with the monthly message for pro', () => {
        const a = show(userWith({ tier: 'free', activeListingsCount: 3 }));
        const free = card(a.cards, 'seller:roleSelector.privateSeller') as HTMLButtonElement;
        expect(free.disabled).toBe(true);
        expect(free.textContent).toContain('seller:roleSelector.limitReachedUpgrade');
        expect(free.querySelector('.bg-red-500')).toBeTruthy();
        a.unmount();
        const b = show(userWith({ tier: 'pro', listingsLimit: 2, listingsCreatedThisMonth: 2, monthResetDate: now }));
        expect(card(b.cards, 'seller:roleSelector.privateSeller').textContent).toContain('Monthly limit reached. Resets next month.');
    });

    it('shows how many were listed as this role', () => {
        const { cards } = show(userWith({ tier: 'pro', listingsLimit: 20, listingsCreatedThisMonth: 3, monthResetDate: now, agentCount: 2, privateSellerCount: 0 }, { agentId: 'a' }));
        expect(card(cards, 'seller:roleSelector.agent').textContent).toContain('seller:roleSelector.asRole#2@seller:roleselector.agent');
        expect(card(cards, 'seller:roleSelector.privateSeller').textContent).not.toContain('asRole');
    });

    it('shows the pro coupons with their durations', () => {
        const { cards } = show(userWith({
            tier: 'pro_yearly' as Sub['tier'], listingsLimit: 20, listingsCreatedThisMonth: 0, monthResetDate: now,
            promotionCoupons: { featured: 2, highlighted: 1, used: 1 } as unknown as Sub['promotionCoupons'],
        }));
        const c = card(cards, 'seller:roleSelector.privateSeller');
        expect(c.textContent).toContain('Promotion Coupons');
        expect(c.textContent).toContain('Featured: 2');
        expect(c.textContent).toContain('Highlighted: 1');
        expect(c.textContent).toContain('14 days each');
        expect(c.textContent).toContain('Used this month: 1');
    });

    it('shows no coupons on a free plan', () => {
        const { cards } = show(userWith({ tier: 'free', promotionCoupons: { featured: 2 } as unknown as Sub['promotionCoupons'] }));
        expect(card(cards, 'seller:roleSelector.privateSeller').textContent).not.toContain('Promotion Coupons');
    });

    it('falls back to the legacy pro subscription, then the legacy free one', () => {
        const a = show(userWith(null, { proSubscription: { isActive: true, plan: 'pro', totalListingsLimit: 100, activeListingsCount: 5 } } as unknown as Partial<User>));
        const c = card(a.cards, 'seller:roleSelector.privateSeller');
        expect(c.textContent).toMatch(/5\s*\/\s*100/);
        expect(c.textContent).toContain('Featured: 1');
        a.unmount();
        const b = show(userWith(null, { freeSubscription: { listingsLimit: 4, activeListingsCount: 1 } } as Partial<User>));
        expect(card(b.cards, 'seller:roleSelector.privateSeller').textContent).toMatch(/1\s*\/\s*4/);
    });
});

describe('plan badges', () => {
    it.each([
        ['trial', 'seller:roleSelector.badges.trial'],
        ['pro_monthly', 'seller:roleSelector.badges.pro'],
        ['enterprise_yearly', 'Enterprise'],
        ['agency_owner', 'seller:roleSelector.badges.agencyOwner'],
        ['agency_agent', 'seller:roleSelector.badges.agencyAgent'],
        ['buyer', 'seller:roleSelector.badges.buyer'],
        ['something_paid', 'seller:roleSelector.badges.pro'],
    ])('labels %s', (tier, badge) => {
        const { cards } = show(userWith({ tier, listingsLimit: 50, listingsCreatedThisMonth: 0, activeListingsCount: 0, monthResetDate: now } as Partial<Sub>));
        expect(card(cards, 'seller:roleSelector.privateSeller').textContent).toContain(badge);
    });
});

describe('Pro required', () => {
    it('sends the seller to pricing without selecting the role', () => {
        const onRoleSelect = vi.fn();
        render(
            <RoleSelector
                currentUser={userWith(null, { proSubscription: { isActive: true, plan: 'none', totalListingsLimit: 10 } } as unknown as Partial<User>)}
                selectedRole={'private_seller' as never}
                onRoleSelect={onRoleSelect}
            />,
        );
        expect(screen.getByText('seller:roleSelector.proRequired.title')).toBeTruthy();
        expect(screen.getByText('seller:roleSelector.badges.proRequired')).toBeTruthy();
        fireEvent.click(screen.getByText('seller:roleSelector.proRequired.button'));
        expect(nav.navigate).toHaveBeenCalledTimes(1);
        expect(onRoleSelect).not.toHaveBeenCalled();
    });
});
