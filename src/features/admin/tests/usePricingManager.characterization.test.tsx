/**
 * Characterization of usePricingManager before its split: the edit form and
 * its defaults, number inputs, the feature list editing, the save payload,
 * the status and visibility switches with their messages, and the labels.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { Product } from '@/src/features/admin/data/productAdminApi';

const m = vi.hoisted(() => {
  const mutation = () => ({ mutateAsync: vi.fn(), error: null as Error | null, isPending: false });
  return { products: [] as unknown[], update: mutation(), status: mutation(), visibility: mutation(), refreshAll: vi.fn() };
});
vi.mock('@/src/features/admin/presentation/hooks/admin-data/useProductAdmin', () => ({
  useProducts: () => ({ data: m.products, isLoading: false, error: null, isRefetching: true }),
  useUpdateProduct: () => m.update,
  useToggleProductStatus: () => m.status,
  useToggleProductVisibility: () => m.visibility,
}));
vi.mock('@/src/features/admin/presentation/hooks/admin-data/cacheInvalidation', () => ({ useRefreshAdminData: () => m.refreshAll }));

import { usePricingManager } from '@/src/features/admin/presentation/hooks/usePricingManager';

const pro = {
  id: 'p1', productId: 'seller_pro', name: 'Pro', type: 'subscription', tier: 'pro', price: 25, currency: 'EUR',
  billingPeriod: 'monthly', features: ['A', 'B', 'C'], targetRole: 'seller', highlighted: true, isActive: true, isVisible: false,
  hasFreeTrial: false,
} as unknown as Product;
const key = (k: string) => ({ key: k, preventDefault: vi.fn() }) as unknown as React.KeyboardEvent;

const setup = () => renderHook(() => usePricingManager());
const editing = (r: ReturnType<typeof setup>) => r.result.current.editingProduct!;

describe('usePricingManager (characterization)', () => {
  beforeEach(() => {
    m.products = [pro];
    [m.update, m.status, m.visibility].forEach(x => { x.mutateAsync.mockReset(); x.error = null; });
  });
  afterEach(() => vi.useRealTimers());

  it('passes the list through and shows the first mutation error', () => {
    m.status.error = new Error('status'); m.visibility.error = new Error('vis');
    const { result } = setup();
    expect([result.current.products, result.current.isRefetching, result.current.mutationError?.message, result.current.refreshAll])
      .toEqual([[pro], true, 'status', m.refreshAll]);
  });

  it('edit fills the missing numbers and opens the window', () => {
    const r = setup();
    act(() => r.result.current.setNewFeature('left over'));
    act(() => r.result.current.handleEdit(pro));
    expect(editing(r)).toEqual({
      ...pro, price: 25, durationDays: 30, displayOrder: 0, trialPeriodDays: 0, gracePeriodDays: 3, listingsLimit: 3,
      promotionCoupons: 0, premiumCoupons: 0, highlightedCoupons: 0, featuredCoupons: 0, agentCoupons: 0, aiMessagesLimit: 3,
      aiInsightsLimit: 3, imageDescriptionLimit: 0, savedSearchesLimit: 3, features: ['A', 'B', 'C'], maxActiveSubscriptions: 0,
      cardStyle: { backgroundColor: '', borderColor: '', textColor: '' },
    });
    expect([r.result.current.isEditModalOpen, r.result.current.newFeature]).toEqual([true, '']);
  });

  it('number inputs: empty means the minimum, junk is ignored, values are clamped', () => {
    const r = setup();
    act(() => r.result.current.handleNumberChange('price', '5'));
    expect(r.result.current.editingProduct).toBeNull();
    act(() => r.result.current.handleEdit(pro));
    act(() => r.result.current.handleNumberChange('price', '', 1));
    expect(editing(r).price).toBe(1);
    act(() => r.result.current.handleNumberChange('price', 'abc'));
    expect(editing(r).price).toBe(1);
    act(() => r.result.current.handleNumberChange('price', '9.75'));
    expect(editing(r).price).toBe(9);
    act(() => r.result.current.handleNumberChange('price', '9.75', 0, true));
    expect(editing(r).price).toBe(9.75);
    act(() => r.result.current.handleNumberChange('listingsLimit', '-4', 2));
    expect(editing(r).listingsLimit).toBe(2);
  });

  it('features: add trimmed, remove, move within bounds, placeholders', () => {
    const r = setup();
    act(() => r.result.current.handleEdit(pro));
    act(() => r.result.current.setNewFeature('   '));
    act(() => r.result.current.handleAddFeature());
    expect(editing(r).features).toEqual(['A', 'B', 'C']);
    act(() => r.result.current.insertPlaceholder('{{n}}'));
    expect(r.result.current.newFeature).toBe('   {{n}}');
    act(() => r.result.current.handleAddFeature());
    expect([editing(r).features, r.result.current.newFeature]).toEqual([['A', 'B', 'C', '{{n}}'], '']);
    act(() => r.result.current.handleMoveFeature(0, 'up'));
    act(() => r.result.current.handleMoveFeature(3, 'down'));
    act(() => r.result.current.handleMoveFeature(0, 'down'));
    expect(editing(r).features).toEqual(['B', 'A', 'C', '{{n}}']);
    act(() => r.result.current.handleRemoveFeature(2));
    expect(editing(r).features).toEqual(['B', 'A', '{{n}}']);
  });

  it('features: inline edit saves trimmed, empty or Escape cancels', () => {
    const r = setup();
    act(() => r.result.current.handleEdit(pro));
    act(() => r.result.current.startEditingFeature(1, 'B'));
    act(() => r.result.current.insertPlaceholder('!'));
    expect([r.result.current.editingFeatureIndex, r.result.current.editingFeatureValue, r.result.current.newFeature]).toEqual([1, 'B!', '']);
    act(() => r.result.current.setEditingFeatureValue(' Bee '));
    const enter = key('Enter');
    act(() => r.result.current.handleFeatureKeyDown(enter));
    expect(enter.preventDefault).toHaveBeenCalled();
    expect([editing(r).features, r.result.current.editingFeatureIndex, r.result.current.editingFeatureValue]).toEqual([['A', 'Bee', 'C'], null, '']);
    act(() => r.result.current.startEditingFeature(0, 'A'));
    act(() => r.result.current.setEditingFeatureValue('  '));
    act(() => r.result.current.saveEditingFeature());
    expect([editing(r).features[0], r.result.current.editingFeatureIndex]).toEqual(['A', null]);
    act(() => r.result.current.startEditingFeature(2, 'C'));
    act(() => r.result.current.handleFeatureKeyDown(key('Escape')));
    expect([r.result.current.editingFeatureIndex, r.result.current.editingFeatureValue]).toEqual([null, '']);
    act(() => r.result.current.startEditingFeature(2, 'C'));
    act(() => r.result.current.handleFeatureKeyDown(key('a')));
    expect(r.result.current.editingFeatureIndex).toBe(2);
    act(() => r.result.current.cancelEditingFeature());
    expect(r.result.current.editingFeatureIndex).toBeNull();
  });

  it('save sends the whole product with numbers and booleans normalized, then closes and announces', async () => {
    m.update.mutateAsync.mockRejectedValueOnce(new Error('x')).mockResolvedValue({});
    const r = setup();
    await act(() => r.result.current.handleSave());
    expect(m.update.mutateAsync).not.toHaveBeenCalled();
    act(() => r.result.current.handleEdit(pro));
    await act(() => r.result.current.handleSave());
    expect(r.result.current.isEditModalOpen).toBe(true);
    expect(r.result.current.successMessage).toBeNull();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await act(() => r.result.current.handleSave());
    expect(m.update.mutateAsync).toHaveBeenLastCalledWith({
      productId: 'p1',
      data: {
        name: 'Pro', description: '', type: 'subscription', tier: 'pro', price: 25, currency: 'EUR', billingPeriod: 'monthly',
        durationDays: 30, features: ['A', 'B', 'C'], targetRole: 'seller', displayOrder: 0, badge: '', badgeColor: '',
        highlighted: true, isActive: true, isVisible: false, hasFreeTrial: false, trialPeriodDays: 0, gracePeriodDays: 3,
        listingsLimit: 3, promotionCoupons: 0, premiumCoupons: 0, highlightedCoupons: 0, featuredCoupons: 0, agentCoupons: 0,
        aiMessagesLimit: 3, aiInsightsLimit: 3, imageDescriptionLimit: 0, savedSearchesLimit: 3, earlyAccessListings: false,
        advancedMarketInsights: false, externalProductId: '', externalPriceId: '', maxActiveSubscriptions: 0, cardStyle: undefined,
      },
    });
    expect([r.result.current.isEditModalOpen, r.result.current.editingProduct, r.result.current.successMessage])
      .toEqual([false, null, 'Product updated successfully!']);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(r.result.current.successMessage).toBeNull();
    act(() => r.result.current.handleEdit({ ...pro, cardStyle: { borderColor: '#000' }, durationDays: 0, gracePeriodDays: 0 } as Product));
    await act(() => r.result.current.handleSave());
    expect(m.update.mutateAsync.mock.calls.at(-1)![0].data).toMatchObject({ cardStyle: { borderColor: '#000' }, durationDays: 30, gracePeriodDays: 0 });
  });

  it('status and visibility switches mark the row busy and announce the new state', async () => {
    const r = setup();
    let finish!: (v: unknown) => void;
    m.status.mutateAsync.mockReturnValueOnce(new Promise(res => { finish = res; }));
    let pending!: Promise<void>;
    act(() => { pending = r.result.current.handleToggleStatus(pro); });
    expect(r.result.current.mutatingProductId).toBe('p1');
    await act(async () => { finish({ product: { isActive: false } }); await pending; });
    expect([r.result.current.mutatingProductId, r.result.current.successMessage]).toEqual([null, 'Product deactivated successfully']);
    m.status.mutateAsync.mockResolvedValueOnce({ product: { isActive: true } });
    await act(() => r.result.current.handleToggleStatus(pro));
    expect(r.result.current.successMessage).toBe('Product activated successfully');
    m.visibility.mutateAsync.mockResolvedValueOnce({ product: { isVisible: true } }).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x'));
    await act(() => r.result.current.handleToggleVisibility(pro));
    expect(r.result.current.successMessage).toBe('Product is now visible');
    await act(() => r.result.current.handleToggleVisibility(pro));
    expect(r.result.current.successMessage).toBe('Product is now hidden');
    await act(() => r.result.current.handleToggleVisibility(pro));
    expect([r.result.current.successMessage, r.result.current.mutatingProductId]).toEqual(['Product is now hidden', null]);
  });

  it('labels prices and tiers', () => {
    const { result } = setup();
    expect([result.current.formatPrice(25, 'EUR', 'monthly'), result.current.formatPrice(250, 'EUR', 'yearly'), result.current.formatPrice(5, 'EUR', 'once')])
      .toEqual(['€25/mo', '€250/yr', '€5/once']);
    expect(['free', 'pro', 'agency', 'buyer', 'x'].map(result.current.getTierColor)).toEqual([
      'bg-gray-100 text-gray-800', 'bg-green-100 text-green-800', 'bg-purple-100 text-purple-800', 'bg-blue-100 text-blue-800', 'bg-gray-100 text-gray-800',
    ]);
  });
});
