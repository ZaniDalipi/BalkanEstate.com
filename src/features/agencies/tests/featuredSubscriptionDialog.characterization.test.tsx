/**
 * Characterization of the featured-plan purchase dialog before its split:
 * loading the plans; the four durations with the built-in prices, labels
 * and badges, or the database's price, features, badge and highlight; the
 * built-in features list; the coupon (what it sends, the applied box for a
 * free and a paid result, the server's or the fallback error, the reset on
 * typing); subscribing (only with a free coupon: what it sends, the success
 * screen, then onSuccess and onClose after 1.5 s; the error); Cancel. The
 * Modal is stubbed to its children; the products hook and the two requests
 * are mocked.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import FeaturedSubscriptionDialog from '@/src/features/agencies/presentation/components/featured/FeaturedSubscriptionDialog';
import { createFeaturedSubscription } from '@/src/features/agencies/data/agencyApi';
import { validateCouponForPrice } from '@/src/features/agencies/data/couponApi';

const products = vi.hoisted(() => ({
  data: [] as Array<{ productId: string; price: number; features?: string[]; badge?: string; highlighted?: boolean }>,
  isPending: false,
}));
vi.mock('@/src/shared/components/classic/Modal', () => ({
  default: ({ isOpen, title, children }: { isOpen: boolean; title: string; children: React.ReactNode }) =>
    isOpen ? <div data-testid="modal" data-title={title}>{children}</div> : null,
}));
vi.mock('@/src/shared/query/hooks/useProducts', () => ({ usePublicProducts: () => ({ data: products.data, isPending: products.isPending }) }));
vi.mock('@/src/features/agencies/data/agencyApi', () => ({ createFeaturedSubscription: vi.fn() }));
vi.mock('@/src/features/agencies/data/couponApi', () => ({ validateCouponForPrice: vi.fn() }));

const createMock = vi.mocked(createFeaturedSubscription);
const validateMock = vi.mocked(validateCouponForPrice);

const setup = () => {
  const props = { isOpen: true, onClose: vi.fn(), onSuccess: vi.fn(), agencyId: 'ag1' };
  return { props, ...render(<FeaturedSubscriptionDialog {...props} />) };
};
const couponInput = () => screen.getByPlaceholderText('agencies:payment.enterCoupon') as HTMLInputElement;
const applyButton = () => screen.getByText('agencies:payment.apply').closest('button')!;
const subscribeButton = (c: HTMLElement) => c.querySelectorAll('.flex.gap-3 > button')[1] as HTMLButtonElement;
const applyCoupon = async (code: string, result: { finalPrice?: number; discount?: number }) => {
  validateMock.mockResolvedValueOnce(result as Awaited<ReturnType<typeof validateCouponForPrice>>);
  fireEvent.change(couponInput(), { target: { value: code } });
  await act(async () => { fireEvent.click(applyButton()); });
};

afterEach(() => {
  products.data = [];
  products.isPending = false;
  createMock.mockReset();
  validateMock.mockReset();
});

describe('FeaturedSubscriptionDialog (characterization)', () => {
  it('loading the plans', () => {
    products.isPending = true;
    const { container } = setup();
    expect(container.innerHTML).toMatchSnapshot();
    expect((applyButton()).disabled).toBe(true);
  });

  it('the built-in plans and features; choosing a duration', () => {
    const { container } = setup();
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('agencies:featuredDialog.duration1week').closest('button')!);
    const week = screen.getByText('agencies:featuredDialog.duration1week').closest('button')!;
    expect(week.className).toContain('border-primary bg-purple-50 shadow-md');
    expect(screen.getByText('€6.99')).toBeTruthy();
  });

  it("the database's price, features, badge and highlight", () => {
    products.data = [
      { productId: 'featured_agency_14days', price: 15, features: ['Top spot', 'Badge'], badge: 'HOT', highlighted: true },
      { productId: 'featured_agency_28days', price: 30, highlighted: false },
      { productId: 'other', price: 1 },
    ];
    const { container } = setup();
    expect(container.querySelector('.grid.grid-cols-2')!.outerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('agencies:featuredDialog.duration2weeks').closest('button')!);
    expect([...container.querySelectorAll('li span')].map(s => s.textContent)).toEqual(['Top spot', 'Badge']);
  });

  it('a free coupon: what it sends, the applied box, then subscribing', async () => {
    const { container, props } = setup();
    expect(subscribeButton(container).disabled).toBe(true);
    await applyCoupon('free100', { finalPrice: 0, discount: 24.99 });
    expect(couponInput().value).toBe('FREE100');
    expect(validateMock).toHaveBeenCalledWith({ couponCode: 'FREE100', price: 24.99, tier: 'featured' });
    expect(container.innerHTML).toMatchSnapshot();
    createMock.mockResolvedValueOnce({ success: true, requiresPayment: false });
    await act(async () => { fireEvent.click(subscribeButton(container)); });
    expect(createMock).toHaveBeenCalledWith('ag1', { interval: '28days', couponCode: 'FREE100', startTrial: false });
    expect(container.innerHTML).toMatchSnapshot();
    expect(props.onClose).not.toHaveBeenCalled();
    await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1), { timeout: 2500 });
    expect(props.onSuccess).toHaveBeenCalledTimes(1);
  });

  it('a paid result keeps subscribing off; typing again hides the box', async () => {
    const { container } = setup();
    await applyCoupon('half', { finalPrice: 12.5, discount: 12.49 });
    expect(container.querySelector('.bg-green-50')!.textContent).toContain('€12.5');
    expect(subscribeButton(container).disabled).toBe(true);
    expect(subscribeButton(container).textContent).toBe('common:ui.featuredSubscriptionDialog.paymentNotAvailableYet');
    fireEvent.change(couponInput(), { target: { value: 'halfx' } });
    expect(container.querySelector('.bg-green-50')).toBeNull();
  });

  it("the coupon's errors: the server's reason, else the fallback", async () => {
    const { container } = setup();
    validateMock.mockRejectedValueOnce({ statusCode: 400, details: { error: 'Coupon expired' } });
    fireEvent.change(couponInput(), { target: { value: 'old' } });
    await act(async () => { fireEvent.click(applyButton()); });
    expect(container.querySelector('.bg-red-50')!.outerHTML).toMatchSnapshot();
    validateMock.mockRejectedValueOnce({ statusCode: 500 });
    await act(async () => { fireEvent.click(applyButton()); });
    expect(container.querySelector('.bg-red-50')!.textContent).toBe('agencies:coupon.errors.invalidCoupon');
  });

  it("subscribing's error, and Cancel", async () => {
    const { container, props } = setup();
    await applyCoupon('free', { finalPrice: 0 });
    createMock.mockRejectedValueOnce(new Error('Server down'));
    await act(async () => { fireEvent.click(subscribeButton(container)); });
    expect(container.querySelector('.bg-red-50')!.textContent).toBe('Server down');
    createMock.mockRejectedValueOnce({});
    await act(async () => { fireEvent.click(subscribeButton(container)); });
    expect(container.querySelector('.bg-red-50')!.textContent).toBe('agencies:payment.error');
    fireEvent.click(screen.getByText('common:cancel'));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});
