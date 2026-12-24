/**
 * Characterization of the product edit form (Admin › Pricing), written against
 * the code before its split (B8h-3). The rendered markup is pinned per product
 * shape, and the inputs are checked to call the handlers they called before.
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import PricingManagerForm from '../presentation/components/PricingManagerForm';
import type { Product } from '../data/productAdminApi';

const agencyPlan: Product = {
  id: 'p1', productId: 'agency_pro', name: 'Agency Pro', description: 'For agencies', type: 'subscription',
  tier: 'pro', price: 99.5, currency: 'EUR', billingPeriod: 'monthly', durationDays: 30,
  features: ['{{listingsLimit}} listings', 'Priority support'], targetRole: 'agency', displayOrder: 2,
  badge: 'Popular', badgeColor: '#ff0000', highlighted: true, isActive: true, isVisible: true,
  hasFreeTrial: true, trialPeriodDays: 14, gracePeriodDays: 3, listingsLimit: 50, promotionCoupons: 2,
  premiumCoupons: 1, highlightedCoupons: 1, featuredCoupons: 0, agentCoupons: 5, aiMessagesLimit: 100,
  aiInsightsLimit: 10, imageDescriptionLimit: 20, savedSearchesLimit: 5, residencesPerYear: 1,
  earlyAccessListings: true, advancedMarketInsights: false, externalProductId: 'prod_1', externalPriceId: 'price_1',
  maxActiveSubscriptions: 0, cardStyle: { backgroundColor: '#ffffff', borderColor: '#000000', textColor: '#111111' },
};

const buyerPlan: Product = {
  ...agencyPlan, id: 'p2', productId: 'buyer_plus', name: 'Buyer Plus', targetRole: 'buyer', type: 'one_time',
  highlighted: false, hasFreeTrial: false, trialPeriodDays: undefined, features: [], badge: undefined,
  cardStyle: undefined, externalProductId: undefined, externalPriceId: undefined, residencesPerYear: undefined,
};

const props = (product: Product, over: Partial<React.ComponentProps<typeof PricingManagerForm>> = {}) => ({
  editingProduct: product,
  setEditingProduct: vi.fn(),
  onClose: vi.fn(),
  onSave: vi.fn(),
  isSaving: false,
  newFeature: '',
  setNewFeature: vi.fn(),
  editingFeatureIndex: null,
  editingFeatureValue: '',
  setEditingFeatureValue: vi.fn(),
  handleAddFeature: vi.fn(),
  handleRemoveFeature: vi.fn(),
  handleMoveFeature: vi.fn(),
  handleNumberChange: vi.fn(),
  handleFeatureKeyDown: vi.fn(),
  insertPlaceholder: vi.fn(),
  startEditingFeature: vi.fn(),
  saveEditingFeature: vi.fn(),
  ...over,
});

describe('PricingManagerForm markup', () => {
  it('an agency plan with features, trial, badge and card style', () => {
    const { container } = render(<PricingManagerForm {...props(agencyPlan)} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a buyer plan with no features, editing state and saving', () => {
    const { container } = render(<PricingManagerForm {...props(buyerPlan, { isSaving: true, newFeature: 'New one' })} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a feature being edited', () => {
    const { container } = render(
      <PricingManagerForm {...props(agencyPlan, { editingFeatureIndex: 1, editingFeatureValue: 'Priority support!' })} />
    );
    expect(container.innerHTML).toMatchSnapshot();
  });
});

describe('PricingManagerForm wiring', () => {
  it('close, cancel and save call their handlers', () => {
    const p = props(agencyPlan);
    render(<PricingManagerForm {...p} />);
    fireEvent.click(screen.getByText('common:cancel'));
    expect(p.onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('common:save'));
    expect(p.onSave).toHaveBeenCalledTimes(1);
  });

  it('text inputs set the product; number inputs go through handleNumberChange', () => {
    const p = props(agencyPlan);
    render(<PricingManagerForm {...p} />);
    fireEvent.change(screen.getByDisplayValue('Agency Pro'), { target: { value: 'Agency Max' } });
    expect(p.setEditingProduct).toHaveBeenLastCalledWith({ ...agencyPlan, name: 'Agency Max' });
    fireEvent.change(screen.getByDisplayValue('prod_1'), { target: { value: 'prod_2' } });
    expect(p.setEditingProduct).toHaveBeenLastCalledWith({ ...agencyPlan, externalProductId: 'prod_2' });
    fireEvent.change(screen.getByDisplayValue('50'), { target: { value: '60' } });
    expect(p.handleNumberChange).toHaveBeenCalled();
    const numberCalls = p.handleNumberChange.mock.calls.map(c => c[0]);
    expect(numberCalls).toContain('listingsLimit');
  });

  it('feature list: start editing, insert a placeholder, add', () => {
    const p = props(agencyPlan, { newFeature: 'x' });
    const { container } = render(<PricingManagerForm {...p} />);
    fireEvent.click(screen.getAllByTitle('admin:common.edit')[0]);
    expect(p.startEditingFeature).toHaveBeenCalledWith(0, '{{listingsLimit}} listings');
    fireEvent.click(screen.getByTitle('admin:pricing.placeholders.agentCouponsDesc'));
    expect(p.insertPlaceholder).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('common:add'));
    expect(p.handleAddFeature).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll('button').length).toBeGreaterThan(10);
  });
});
