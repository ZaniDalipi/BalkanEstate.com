import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PlanSelect } from './PlanSelect';

const products = [
  { productId: 'pro_yearly', name: 'Pro Yearly', tier: 'pro', billingPeriod: 'yearly', isActive: true },
  { productId: 'agency_agent_yearly', name: 'Agency Pro', tier: 'pro', billingPeriod: 'yearly', isActive: true },
];

const shownPlan = () => {
  const select = screen.getByRole('combobox') as HTMLSelectElement;
  return { value: select.value, text: select.selectedOptions[0]?.textContent };
};

describe('PlanSelect', () => {
  it('shows the plan of an agency member', () => {
    render(<PlanSelect products={products} value="agency_agent_yearly" onChange={vi.fn()} />);
    expect(shownPlan()).toEqual({ value: 'agency_agent_yearly', text: 'Agency Pro' });
  });

  it('shows a plan it does not know by its id, not as no plan', () => {
    render(<PlanSelect products={products} value="some_new_plan" onChange={vi.fn()} />);
    expect(shownPlan()).toEqual({ value: 'some_new_plan', text: 'some_new_plan' });
  });

  it('is empty without a plan and reports the one chosen', () => {
    const onChange = vi.fn();
    render(<PlanSelect products={products} value="" onChange={onChange} />);
    expect(shownPlan().value).toBe('');
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'pro_yearly' } });
    expect(onChange).toHaveBeenCalledWith('pro_yearly');
  });

  it('shows a placeholder while the plans load, and offers another try when they do not', () => {
    const onRetry = vi.fn();
    const { rerender } = render(<PlanSelect products={[]} value="" onChange={vi.fn()} isLoading />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).toBeNull();
    rerender(<PlanSelect products={[]} value="pro_yearly" onChange={vi.fn()} onRetry={onRetry} />);
    expect(shownPlan().value).toBe('pro_yearly');
    fireEvent.click(screen.getByRole('button'));
    expect(onRetry).toHaveBeenCalled();
  });
});
