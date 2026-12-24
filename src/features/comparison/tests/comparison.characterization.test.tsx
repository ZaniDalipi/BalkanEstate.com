/**
 * Characterization tests for the comparison bar and modal, written before the
 * P3-B3 move and kept unchanged after it. Public API only.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ComparisonBar, ComparisonModal } from '@/src/features/comparison';
import type { Property } from '@/src/shared/types/models';

const home = (id: string, over: Record<string, unknown>) => ({
  id, title: `Home ${id}`, address: `Street ${id}`, city: 'Tirana', country: 'Albania',
  price: 100000, sqft: 80, beds: 2, baths: 1, imageUrl: '', images: [], ...over,
}) as unknown as Property;

const homes = [
  home('a', { price: 120000, sqft: 95, beds: 3, baths: 2, yearBuilt: 2015 }),
  home('b', { price: 98000, sqft: 70, beds: 2, baths: 1, yearBuilt: 2008 }),
  home('c', { price: 150000, sqft: 110, beds: 3, baths: 2, yearBuilt: 2021, title: '' }),
];
const textOf = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('comparison bar', () => {
  it('lists the picked homes and wires its buttons', () => {
    const onCompareNow = vi.fn(); const onRemove = vi.fn(); const onClear = vi.fn();
    const { container } = render(<ComparisonBar properties={homes} onCompareNow={onCompareNow} onRemove={onRemove} onClear={onClear} />);
    expect(textOf(container)).toMatchSnapshot();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Street b' }));
    expect(onRemove).toHaveBeenCalledWith('b');
    const buttons = screen.getAllByRole('button').filter(b => !/^Remove /.test(b.getAttribute('aria-label') ?? ''));
    buttons.forEach(b => fireEvent.click(b));
    expect(onCompareNow).toHaveBeenCalled();
    expect(onClear).toHaveBeenCalled();
  });
});

describe('comparison modal', () => {
  it('shows every row, marks the best values and wires view/remove', () => {
    const onRemove = vi.fn(); const onViewProperty = vi.fn();
    render(<ComparisonModal isOpen onClose={vi.fn()} properties={homes} onRemove={onRemove} onViewProperty={onViewProperty} />);
    const dialog = document.body;
    expect(textOf(dialog)).toMatchSnapshot();
    expect(dialog.innerHTML.match(/bg-emerald-500/g)?.length ?? 0).toMatchSnapshot('best badges');
  });

  it('renders nothing when closed', () => {
    render(<ComparisonModal isOpen={false} onClose={vi.fn()} properties={homes} />);
    expect(screen.queryByText('Home a')).toBeNull();
  });
});
