/**
 * Characterization of the promotion-coupon create window before its split:
 * markup for a preset duration and a custom date, idle and creating
 * (snapshots), and what the presets, fields, tier checkboxes, submit and
 * close call.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CreateCouponModal } from '@/src/features/admin/presentation/components/PromotionCouponManagerForm';
import type { CreateCouponData } from '@/src/features/admin/presentation/hooks/usePromotionCouponManager';

const coupon: CreateCouponData = {
  code: 'SUMMER', description: 'Summer', discountType: 'percentage', discountValue: 25, validUntil: '2026-08-01T10:00',
  maxTotalUses: 0, maxUsesPerUser: 1, applicableTiers: ['highlight'], minimumPurchaseAmount: 0, isPublic: false, notes: 'n',
};
const durations = [{ value: 7, label: '1 week' }, { value: 30, label: '1 month' }, { value: 0, label: 'Custom' }] as const;

const props = (over: { newCoupon?: CreateCouponData; couponDuration?: number; isCreating?: boolean } = {}) => ({
  newCoupon: coupon, setNewCoupon: vi.fn(), couponDuration: 7, setCouponDuration: vi.fn(), durationOptions: durations,
  applyPreset: vi.fn(), getTierBadgeColor: (tier: string) => `tier-${tier}`,
  onSubmit: vi.fn((e: React.FormEvent) => e.preventDefault()), onClose: vi.fn(), isCreating: false, ...over,
});

describe('CreateCouponModal (characterization)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T09:30:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('markup with a preset duration, idle', () => {
    expect(render(<CreateCouponModal {...props()} />).container.innerHTML).toMatchSnapshot();
  });

  it('markup with a custom date, fixed amount, all limits set, creating', () => {
    const p = props({
      couponDuration: 0, isCreating: true,
      newCoupon: { ...coupon, discountType: 'fixed', maxTotalUses: 50, minimumPurchaseAmount: 10, isPublic: true, applicableTiers: undefined },
    });
    expect(render(<CreateCouponModal {...p} />).container.innerHTML).toMatchSnapshot();
  });

  it('presets and durations', () => {
    const p = props();
    render(<CreateCouponModal {...p} />);
    fireEvent.click(screen.getByText('admin:promotionCoupons.presets.test100'));
    fireEvent.click(screen.getByText('admin:promotionCoupons.presets.welcome'));
    fireEvent.click(screen.getByText('admin:promotionCoupons.presets.seasonal'));
    expect(p.applyPreset.mock.calls).toEqual([['test100'], ['welcome'], ['seasonal']]);
    fireEvent.click(screen.getByText('1 month'));
    expect(p.setCouponDuration).toHaveBeenCalledWith(30);
  });

  it('each field updates the coupon; typing a date switches to custom', () => {
    const p = props({ newCoupon: { ...coupon, maxTotalUses: 5 } });
    const c = p.newCoupon;
    render(<CreateCouponModal {...p} />);
    fireEvent.change(screen.getByDisplayValue('SUMMER'), { target: { value: 'fall' } });
    fireEvent.change(screen.getByDisplayValue('Summer'), { target: { value: 'Fall' } });
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'fixed' } });
    fireEvent.change(screen.getByDisplayValue('25'), { target: { value: '' } });
    fireEvent.change(screen.getByDisplayValue('2026-08-01T10:00'), { target: { value: '2026-09-01T10:00' } });
    fireEvent.change(screen.getByPlaceholderText('admin:promotionCoupons.form.optionalPlaceholder'), { target: { value: '12' } });
    fireEvent.change(screen.getByDisplayValue('5'), { target: { value: '' } });
    fireEvent.change(screen.getByDisplayValue('1'), { target: { value: '0' } });
    fireEvent.change(screen.getByDisplayValue('n'), { target: { value: 'm' } });
    expect(p.setNewCoupon.mock.calls.map(x => x[0])).toEqual([
      { ...c, code: 'FALL' }, { ...c, description: 'Fall' }, { ...c, discountType: 'fixed' }, { ...c, discountValue: 0 },
      { ...c, validUntil: '2026-09-01T10:00' }, { ...c, minimumPurchaseAmount: 12 }, { ...c, maxTotalUses: 0 },
      { ...c, maxUsesPerUser: 1 }, { ...c, notes: 'm' },
    ]);
    expect(p.setCouponDuration).toHaveBeenCalledWith(0);
  });

  it('tier checkboxes add and remove; public toggles; submit and close', () => {
    const p = props();
    const { container } = render(<CreateCouponModal {...p} />);
    const boxes = screen.getAllByRole('checkbox');
    fireEvent.click(boxes[0]);
    fireEvent.click(boxes[1]);
    fireEvent.click(boxes[3]);
    expect(p.setNewCoupon.mock.calls.map(x => x[0])).toEqual([
      { ...coupon, applicableTiers: ['highlight', 'featured'] }, { ...coupon, applicableTiers: [] }, { ...coupon, isPublic: true },
    ]);
    fireEvent.submit(container.querySelector('form')!);
    expect(p.onSubmit).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('admin:common.cancel'));
    fireEvent.click(container.querySelector('.sticky button')!);
    expect(p.onClose).toHaveBeenCalledTimes(2);
  });
});
