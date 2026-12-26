import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PlanSelect } from './PlanSelect';

const shownPlan = () => {
  const select = screen.getByRole('combobox') as HTMLSelectElement;
  return { value: select.value, text: select.selectedOptions[0]?.textContent };
};

describe('PlanSelect', () => {
  it('shows the plan of an agency member', () => {
    render(<PlanSelect value="agency_agent_yearly" onChange={vi.fn()} />);
    expect(shownPlan().value).toBe('agency_agent_yearly');
  });

  it('shows a plan it does not know by its id, not as no plan', () => {
    render(<PlanSelect value="some_new_plan" onChange={vi.fn()} />);
    expect(shownPlan()).toEqual({ value: 'some_new_plan', text: 'some_new_plan' });
  });

  it('is empty without a plan and reports the one chosen', () => {
    const onChange = vi.fn();
    render(<PlanSelect value="" onChange={onChange} />);
    expect(shownPlan().value).toBe('');
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'pro_yearly' } });
    expect(onChange).toHaveBeenCalledWith('pro_yearly');
  });
});
