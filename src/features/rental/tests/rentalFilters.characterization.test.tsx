/**
 * Characterization tests for RentalFilters, written before the P3-B6d split and kept unchanged
 * after it. Compact (desktop panel) and full (phone sheet): the selects, prices as number or
 * null, beds/baths, the yes/any checkboxes, the available/rented switch, and the actions.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Filters } from '@/types';
import { initialRentalFilters } from '../domain/rentalFilters';

const translate = (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key);
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useTranslation: () => ({ t: translate, i18n: { language: 'en' } }),
}));

import RentalFilters from '../presentation/components/RentalFilters';

const onFilterChange = vi.fn();
const onSearch = vi.fn();
const onReset = vi.fn();
const onSaveSearch = vi.fn();

const base = (over: Partial<Filters> = {}) => ({ ...initialRentalFilters(null, ''), ...over }) as Filters;
const show = (filters: Filters, compact: boolean, extra: Record<string, unknown> = {}) =>
  render(<RentalFilters filters={filters} onFilterChange={onFilterChange} onSearch={onSearch} onReset={onReset}
    onSaveSearch={onSaveSearch} compact={compact} {...extra} />);
const selects = () => screen.getAllByRole('combobox') as HTMLSelectElement[];
const selectWith = (optionValue: string) => selects().find(s => Array.from(s.options).some(o => o.value === optionValue))!;

beforeEach(() => { onFilterChange.mockReset(); onSearch.mockReset(); onReset.mockReset(); onSaveSearch.mockReset(); });

describe.each([true, false])('RentalFilters (compact=%s)', (compact) => {
  it('has the six selects', () => {
    show(base(), compact);
    expect(selects()).toHaveLength(6);
  });

  it('sets country, type, furnishing and sort', () => {
    show(base(), compact);
    fireEvent.change(selectWith('Albania'), { target: { value: 'Albania' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('country', 'Albania');
    fireEvent.change(selectWith('apartment'), { target: { value: 'house' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('propertyType', 'house');
    fireEvent.change(selectWith('semi-furnished'), { target: { value: 'furnished' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('furnishing', 'furnished');
    fireEvent.change(selectWith('price-low'), { target: { value: 'price-high' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('sortBy', 'price-high');
  });

  it('turns prices, beds and baths into numbers, and empty into null', () => {
    show(base({ minPrice: 300 }), compact);
    const [min, max] = screen.getAllByRole('spinbutton');
    fireEvent.change(min, { target: { value: '' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('minPrice', null);
    fireEvent.change(max, { target: { value: '900' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('maxPrice', 900);
    const beds = selects().find(s => s.options.length === 6)!;
    fireEvent.change(beds, { target: { value: '3' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('beds', 3);
    const baths = selects().find(s => s.options.length === 5 && s.options[1].value === '1')!;
    fireEvent.change(baths, { target: { value: '' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('baths', null);
  });

  it('ticks yes/any checkboxes', () => {
    show(base({ hasElevator: true }), compact);
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    // Changed on purpose: terrace and basement were added after balcony (6 boxes, was 4).
    expect(boxes).toHaveLength(6);
    expect(boxes.map(b => b.checked)).toEqual([false, false, false, false, false, true]);
    fireEvent.click(boxes[0]);
    expect(onFilterChange).toHaveBeenLastCalledWith('petsAllowed', true);
    fireEvent.click(boxes[5]);
    expect(onFilterChange).toHaveBeenLastCalledWith('hasElevator', null);
  });

  it('switches to rented homes', () => {
    show(base(), compact);
    fireEvent.click(screen.getByRole('radio', { name: 'Rented' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('saleStatus', 'closed');
  });

  it('runs the actions', () => {
    show(base(), compact);
    fireEvent.click(screen.getByRole('button', { name: 'rental:filters.search' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Search' }));
    fireEvent.click(screen.getByRole('button', { name: 'rental:filters.reset' }));
    expect([onSearch, onSaveSearch, onReset].map(f => f.mock.calls.length)).toEqual([1, 1, 1]);
  });
});

describe('RentalFilters labels and options', () => {
  it('uses the short air-conditioning label in the compact panel and hides its actions on request', () => {
    const r = show(base(), true, { hideActions: true });
    expect(screen.getByText('rental:filters.acShort')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'rental:filters.search' })).toBeNull();
    r.unmount();
    show(base(), false, { isSaving: true });
    expect(screen.getByText('rental:filters.airConditioning')).toBeTruthy();
    expect(screen.getByText('Rented homes show the rent they were let for — open one to compare rents around it.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Saving...' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
