/**
 * Characterization of the promotion-plan edit window before its split: the
 * markup for a listing plan, an agency plan, a special offer with a bad date
 * range and the preview (snapshots), and what its fields and buttons call.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { EditPlanModal } from '@/src/features/admin/presentation/components/promotion-plans/EditPlanModal';
import type { PromotionPlan } from '@/src/features/admin/data/promotionPlanAdminApi';

const listing = {
  id: 'p1', category: 'listing', tier: 'featured', name: 'Featured', description: 'Top of the list', icon: '⭐',
  pricing: { duration7: 5, duration14: 9, duration28: 15, duration30: 16, duration90: 40, fixedPrice: 0, fixedDuration: '' },
  features: ['Top placement', 'Badge'], visibilityMultiplier: '3x', displayOrder: 1, badge: 'Popular', badgeColor: 'purple',
  highlighted: true, isAddOn: false, cardStyle: { gradientFrom: 'from-purple-500', gradientTo: 'to-purple-700' },
  isActive: true, isVisible: true, isSpecialOffer: false,
} as unknown as PromotionPlan;

const props = (plan: Partial<PromotionPlan> = {}, over: Record<string, unknown> = {}) => ({
  plan: { ...listing, ...plan } as PromotionPlan, onChange: vi.fn(), onSave: vi.fn(), onClose: vi.fn(),
  newFeature: 'Alerts', setNewFeature: vi.fn(), onAddFeature: vi.fn(), onRemoveFeature: vi.fn(), onApplyPreset: vi.fn(),
  showPreview: false, setShowPreview: vi.fn(), isSaving: false, ...over,
});

describe('EditPlanModal (characterization)', () => {
  it('a listing plan', () => {
    const { container } = render(<EditPlanModal {...props()} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a new agency plan', () => {
    const { container } = render(<EditPlanModal {...props({ id: '', category: 'agency' } as Partial<PromotionPlan>)} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a special offer with the end before the start, the preview, while saving', () => {
    const { container } = render(<EditPlanModal {...props(
      { isSpecialOffer: true, availableFrom: '2026-05-10', availableTo: '2026-05-01' } as Partial<PromotionPlan>,
      { showPreview: true, isSaving: true },
    )} />);
    expect(container.innerHTML).toMatchSnapshot();
    expect(screen.getByText('admin:promotionPlans.dateError')).toBeTruthy();
  });

  it('fields, features, presets and buttons call their handlers', () => {
    const p = props();
    render(<EditPlanModal {...p} />);
    fireEvent.change(screen.getByDisplayValue('Featured'), { target: { value: 'Premium' } });
    expect(p.onChange).toHaveBeenLastCalledWith({ ...listing, name: 'Premium' });
    fireEvent.change(screen.getByDisplayValue('Popular'), { target: { value: 'Hot' } });
    expect(p.onChange).toHaveBeenLastCalledWith({ ...listing, badge: 'Hot' });
    const input = screen.getByDisplayValue('Alerts');
    fireEvent.change(input, { target: { value: 'Alerts!' } });
    expect(p.setNewFeature).toHaveBeenCalledWith('Alerts!');
    fireEvent.keyPress(input, { key: 'Enter', code: 'Enter', charCode: 13 });
    expect(p.onAddFeature).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTitle('cyan'));
    expect(p.onApplyPreset).toHaveBeenCalledWith('cyan');
    fireEvent.click(screen.getByTitle('admin:common.preview'));
    expect(p.setShowPreview).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByText('common:cancel'));
    expect(p.onClose).toHaveBeenCalled();
    fireEvent.click(screen.getByText('common:save'));
    expect(p.onSave).toHaveBeenCalled();
  });

  it('every input reports its change', () => {
    const p = props({ isSpecialOffer: true } as Partial<PromotionPlan>);
    const { container } = render(<EditPlanModal {...p} />);
    const fields = Array.from(container.querySelectorAll('input, textarea, select')) as HTMLInputElement[];
    const calls = fields.map((el) => {
      p.onChange.mockClear();
      if (el.type === 'checkbox') fireEvent.click(el);
      else fireEvent.change(el, { target: { value: el.type === 'number' ? '7' : el.tagName === 'SELECT' ? (el as unknown as HTMLSelectElement).options[0]?.value ?? '' : 'x' } });
      return p.onChange.mock.calls[0]?.[0] ?? null;
    });
    expect(calls).toMatchSnapshot();
  });
});
