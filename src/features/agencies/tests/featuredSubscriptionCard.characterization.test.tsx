/**
 * Characterization of the agency's featured-plan card before its split:
 * loading; featured without a plan (time left by colour, the end date);
 * no plan (the upgrade button, with the cheapest weekly price when the
 * products are known); an active plan (status, progress bar and its
 * colours, dates, price and discount, coupon, cancel at period end), a
 * trial, and an expired or canceled plan with and without the renew
 * prompt; an unknown status. Date is fixed (only Date is faked).
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import FeaturedSubscriptionCard from '@/src/features/agencies/presentation/components/featured/FeaturedSubscriptionCard';
import type { FeaturedAgencyStatus, FeaturedSubscription } from '@/src/features/agencies/data/agencyApi';

const state = vi.hoisted(() => ({
  subscription: null as FeaturedSubscription | null,
  agencyStatus: null as FeaturedAgencyStatus | null,
  loading: false,
  products: [] as Array<{ productId: string; price: number }>,
}));
vi.mock('@/src/features/agencies/presentation/hooks/useFeaturedSubscription', () => ({
  useFeaturedSubscription: () => ({ subscription: state.subscription, agencyStatus: state.agencyStatus, loading: state.loading }),
}));
vi.mock('@/src/shared/query/hooks/useProducts', () => ({ usePublicProducts: () => ({ data: state.products }) }));

const plan = (over: Partial<FeaturedSubscription> = {}): FeaturedSubscription => ({
  status: 'active', interval: 'monthly', startDate: '2024-06-01T00:00:00Z', currentPeriodEnd: '2024-07-01T00:00:00Z',
  price: 49, discountApplied: 0, ...over,
});
const view = (onUpgrade?: () => void) => render(<FeaturedSubscriptionCard agencyId="a1" onUpgrade={onUpgrade} />).container;

beforeEach(() => { vi.useFakeTimers({ now: new Date('2024-06-21T12:00:00Z'), toFake: ['Date'] }); });
afterEach(() => {
  vi.useRealTimers();
  Object.assign(state, { subscription: null, agencyStatus: null, loading: false, products: [] });
});

describe('FeaturedSubscriptionCard (characterization)', () => {
  it('loading', () => {
    state.loading = true;
    expect(view().innerHTML).toMatchSnapshot();
  });

  it('featured without a plan: time left by colour, with and without an end date', () => {
    state.agencyStatus = { isFeatured: true, daysRemaining: 1, featuredEndDate: '2024-06-22T00:00:00Z' };
    const a = view().innerHTML;
    expect(a).toMatchSnapshot();
    state.agencyStatus = { isFeatured: true, daysRemaining: 5 };
    expect(view().querySelector('.text-lg.font-bold:not(h3)')!.className).toContain('text-yellow-600');
    state.agencyStatus = { isFeatured: true, daysRemaining: 12 };
    expect(view().querySelector('.text-lg.font-bold:not(h3)')!.className).toContain('text-green-600');
  });

  it('no plan: the upgrade button, with and without a starting price', () => {
    const onUpgrade = vi.fn();
    state.agencyStatus = { isFeatured: true, daysRemaining: 0 };
    expect(view(onUpgrade).innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('agencies:featured.subscription.getFeaturedNow'));
    expect(onUpgrade).toHaveBeenCalledTimes(1);
    state.products = [{ productId: 'other', price: 1 }, { productId: 'featured_agency_7days', price: 19 }];
    view(onUpgrade);
    expect(screen.getByText('agencies:featured.subscription.getFeaturedFrom')).toBeTruthy();
  });

  it('an active plan with a coupon, a discount and cancel at period end', () => {
    const onUpgrade = vi.fn();
    state.subscription = plan({ discountApplied: 10, appliedCouponCode: 'SAVE10', cancelAtPeriodEnd: true });
    expect(view(onUpgrade).innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('agencies:featured.subscription.boostVisibility'));
    expect(onUpgrade).toHaveBeenCalledTimes(1);
  });

  it('a trial near its end: red, no percentage inside the bar; yellow in between', () => {
    state.subscription = plan({ status: 'trial', isTrial: true, startDate: '2024-06-08T00:00:00Z', currentPeriodEnd: '2024-06-23T00:00:00Z' });
    expect(view().innerHTML).toMatchSnapshot();
    state.subscription = plan({ currentPeriodEnd: '2024-06-27T00:00:00Z' });
    const c = view();
    expect(c.querySelector('.h-full')!.className).toContain('bg-yellow-500');
  });

  it('expired with the renew prompt; canceled without onUpgrade; an unknown status', () => {
    const onUpgrade = vi.fn();
    state.subscription = plan({ status: 'expired', currentPeriodEnd: '2024-06-10T00:00:00Z' });
    expect(view(onUpgrade).innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('agencies:featured.subscription.renewNow'));
    expect(onUpgrade).toHaveBeenCalledTimes(1);
    state.subscription = plan({ status: 'canceled' });
    const c = view();
    expect(c.textContent).not.toContain('agencies:featured.subscription.renewNow');
    expect(c.textContent).toContain('agencies:featured.subscription.endedOn');
    state.subscription = plan({ status: 'past_due' });
    expect(view().querySelector('.rounded-full.border')!.outerHTML).toMatchSnapshot();
  });
});
