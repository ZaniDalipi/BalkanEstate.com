/**
 * Characterization tests for VillaFilters, written before the P3-B6d split and kept unchanged
 * after it. Compact (desktop row) and full (phone sheet): the view, pool/garden and amenity
 * chips, beds/baths steps, the price checks, Reset only with active filters, Save and Search.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Filters } from '@/src/shared/types/models';
import { initialFilters } from '@/src/shared/types';
// The villa page's old starting filters, kept as the fixture.
const initialVillaFilters = (_: string): Filters => ({ ...initialFilters, listingType: 'rent', propertyType: 'luxury-villa' });

const translate = (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key);
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useTranslation: () => ({ t: translate, i18n: { language: 'en' } }),
}));

import VillaFilters from '../presentation/components/VillaFilters';

const onFilterChange = vi.fn();
const onSearch = vi.fn();
const onReset = vi.fn();
const onSaveSearch = vi.fn();

const base = (over: Partial<Filters> & Record<string, unknown> = {}) => ({ ...initialVillaFilters(''), ...over }) as Filters;
const show = (filters: Filters, compact: boolean, extra: Record<string, unknown> = {}) =>
  render(<VillaFilters filters={filters} onFilterChange={onFilterChange} onSearch={onSearch} onReset={onReset}
    onSaveSearch={onSaveSearch} compact={compact} {...extra} />);

beforeEach(() => { onFilterChange.mockReset(); onSearch.mockReset(); onReset.mockReset(); onSaveSearch.mockReset(); });

describe.each([true, false])('VillaFilters (compact=%s)', (compact) => {
  it('toggles a view type on and back to any', () => {
    const { unmount } = show(base(), compact);
    fireEvent.click(screen.getByRole('button', { name: 'Sea View' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('viewType', 'sea');
    unmount();
    show(base({ viewType: 'sea' }), compact);
    fireEvent.click(screen.getByRole('button', { name: 'Sea View' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('viewType', 'any');
  });

  it('turns pool on with true and off with null, and toggles amenity tags', () => {
    const { unmount } = show(base({ amenities: ['sauna'] }), compact);
    fireEvent.click(screen.getByRole('button', { name: 'Pool' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('hasPool', true);
    fireEvent.click(screen.getByRole('button', { name: 'Wine Cellar' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('amenities', ['sauna', 'wine cellar']);
    fireEvent.click(screen.getByRole('button', { name: 'Sauna' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('amenities', []);
    unmount();
    show(base({ hasGarden: true }), compact);
    fireEvent.click(screen.getByRole('button', { name: 'Garden' }));
    expect(onFilterChange).toHaveBeenLastCalledWith('hasGarden', null);
  });

  it('steps beds and baths, with Any as null', () => {
    show(base({ beds: 4 }), compact);
    const anys = screen.getAllByRole('button', { name: 'Any' });
    expect(anys).toHaveLength(2);
    fireEvent.click(anys[0]);
    expect(onFilterChange).toHaveBeenLastCalledWith('beds', null);
    fireEvent.click(screen.getAllByRole('button', { name: '5+' })[0]);
    expect(onFilterChange).toHaveBeenLastCalledWith('beds', 5);
    fireEvent.click(screen.getAllByRole('button', { name: '2+' })[0]);
    expect(onFilterChange).toHaveBeenLastCalledWith('baths', 2);
  });

  it('cleans the price: empty and negative are null, decimals round down', () => {
    show(base({ minPrice: 100 }), compact);
    const min = screen.getByLabelText('Min price per night');
    fireEvent.change(min, { target: { value: '' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('minPrice', null);
    fireEvent.change(min, { target: { value: '-5' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('minPrice', null);
    fireEvent.change(screen.getByLabelText('Max price per night'), { target: { value: '250.7' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('maxPrice', 250);
  });

  it('flags a minimum above the maximum', () => {
    show(base({ minPrice: 500, maxPrice: 100 }), compact);
    expect(screen.getByLabelText('Min price per night').getAttribute('aria-invalid')).toBe('true');
    expect(Boolean(screen.queryByRole('alert'))).toBe(!compact);
  });

  it('changes the country', () => {
    show(base(), compact);
    const select = compact ? screen.getByLabelText('Country') : screen.getAllByRole('combobox')[0];
    // Main's search-in-URL change: the options carry the country key, not its name.
    fireEvent.change(select, { target: { value: 'albania' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('country', 'albania');
  });

  it('saves the search', () => {
    show(base(), compact);
    fireEvent.click(screen.getByRole('button', { name: 'Save Search' }));
    expect(onSaveSearch).toHaveBeenCalledTimes(1);
  });
});

describe('VillaFilters compact actions', () => {
  it('shows Reset only with an active filter, and no actions when hidden', () => {
    const { unmount } = show(base(), true);
    expect(screen.queryByRole('button', { name: /Reset/ })).toBeNull();
    unmount();
    const r = show(base({ hasPool: true }), true);
    fireEvent.click(screen.getByRole('button', { name: /Reset/ }));
    expect(onReset).toHaveBeenCalledTimes(1);
    r.unmount();
    show(base({ hasPool: true }), true, { hideActions: true });
    expect(screen.queryByRole('button', { name: /Reset/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save Search' })).toBeNull();
  });

  it('shows Saving… while saving', () => {
    show(base(), true, { isSaving: true });
    expect((screen.getByRole('button', { name: 'Saving…' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('VillaFilters full sheet', () => {
  it('sets furnishing, searches and resets', () => {
    show(base(), false);
    fireEvent.change(screen.getAllByRole('combobox')[1], { target: { value: 'furnished' } });
    expect(onFilterChange).toHaveBeenLastCalledWith('furnishing', 'furnished');
    fireEvent.click(screen.getByRole('button', { name: 'Search Villas' }));
    expect(onSearch).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Reset all filters' }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
