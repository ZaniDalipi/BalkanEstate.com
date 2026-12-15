import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { initialFilters, type Filters } from '@/types';
import { applyFilterPatch } from '@/utils/bedroomFilter';
import QuickFilterBar from '../presentation/components/quickFilters/QuickFilterBar';

vi.mock('react-i18next', async () => (await import('@/src/features/developments/components/public/explorer/__tests__/i18nMock')).default);

function Harness({ onReset = () => undefined, propertyTypes, resultCount = 12 }: {
  onReset?: () => void;
  propertyTypes?: readonly Filters['propertyType'][] | null;
  resultCount?: number | null;
}) {
  const [filters, setFilters] = useState<Filters>(initialFilters);
  return (
    <QuickFilterBar
      filters={filters}
      onFiltersChange={(patch) => setFilters((f) => applyFilterPatch(f, patch))}
      onResetAll={onReset}
      resultCount={resultCount}
      propertyTypes={propertyTypes}
    />
  );
}

const chip = (name: RegExp) => screen.getByRole('button', { name });

describe('QuickFilterBar', () => {
  it('applies a price range once, and the chip then names it', async () => {
    render(<Harness />);
    fireEvent.click(chip(/^Price$/));
    fireEvent.change(screen.getByPlaceholderText('Min Price'), { target: { value: '100000' } });
    fireEvent.change(screen.getByPlaceholderText('Max Price'), { target: { value: '300000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Price' })).toBeNull());
    expect(chip(/Price: €100k–€300k/)).toBeTruthy();
  });

  it('explains a minimum above the maximum and keeps the panel open', () => {
    render(<Harness />);
    fireEvent.click(chip(/^Price$/));
    fireEvent.change(screen.getByPlaceholderText('Min Price'), { target: { value: '500000' } });
    fireEvent.change(screen.getByPlaceholderText('Max Price'), { target: { value: '100000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByRole('alert').textContent).toMatch(/minimum price is above/);
    expect(screen.getByRole('dialog', { name: 'Price' })).toBeTruthy();
  });

  it('picks beds, baths and a property type at once', () => {
    render(<Harness />);
    fireEvent.click(chip(/^Beds & baths$/));
    const [beds2, baths2] = screen.getAllByRole('button', { name: '2+' });
    fireEvent.click(beds2);
    fireEvent.click(baths2);
    expect(chip(/Beds & baths: 2\+ bd · 2\+ ba/)).toBeTruthy();

    fireEvent.click(chip(/^Property Type$/));
    fireEvent.click(screen.getByRole('button', { name: 'Villa' }));
    expect(chip(/Property Type: Villa/)).toBeTruthy();
  });

  it('keeps one panel open at a time and closes on Esc', async () => {
    render(<Harness />);
    fireEvent.click(chip(/^Price$/));
    fireEvent.click(chip(/^Property Type$/));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Price' })).toBeNull());
    expect(screen.getByRole('dialog', { name: 'Property Type' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('applies More filters as they are chosen and counts them on the chip', async () => {
    const onReset = vi.fn();
    render(<Harness onReset={onReset} />);
    fireEvent.click(chip(/^More Filters$/));
    fireEvent.click(screen.getByRole('button', { name: 'Balcony' }));
    fireEvent.click(screen.getByRole('button', { name: 'Agent' }));
    expect(chip(/More Filters · 2/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset all filters' }));
    expect(onReset).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'See 12 results' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('explains a reversed size range and does not apply it', () => {
    render(<Harness />);
    fireEvent.click(chip(/^More Filters$/));
    const [min, max] = screen.getAllByPlaceholderText(/^Min$|^Max$/).slice(0, 2);
    fireEvent.change(min, { target: { value: '200' } });
    fireEvent.change(max, { target: { value: '50' } });
    fireEvent.blur(max);
    expect(screen.getByRole('alert').textContent).toMatch(/minimum is above/);
    expect(chip(/^More Filters$/)).toBeTruthy();
  });

  it('shows a placeholder instead of a count while results load', () => {
    render(<Harness resultCount={null} />);
    fireEvent.click(chip(/^More Filters$/));
    expect(screen.getByText('Counting results')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /See \d+ results/ })).toBeNull();
  });

  it('offers only the types a page lists (rentals)', () => {
    render(<Harness propertyTypes={['apartment', 'house']} />);
    fireEvent.click(chip(/^Property Type$/));
    expect(screen.getByRole('button', { name: 'House' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Land' })).toBeNull();
  });

  it('leaves the type chip out where the type is fixed (villas)', () => {
    render(<Harness propertyTypes={null} />);
    expect(screen.queryByRole('button', { name: /Property Type/ })).toBeNull();
    expect(chip(/^Price$/)).toBeTruthy();
  });

  it('offers terrace and basement tiles, a view, a distance and keywords', () => {
    render(<Harness />);
    fireEvent.click(chip(/^More Filters$/));
    fireEvent.click(screen.getByRole('button', { name: 'Terrace' }));
    fireEvent.click(screen.getByRole('button', { name: 'Basement' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sea View' }));
    fireEvent.change(screen.getByLabelText('To Sea/Beach'), { target: { value: '2' } });
    const keywords = screen.getByRole('textbox', { name: 'Keywords' });
    fireEvent.change(keywords, { target: { value: 'fireplace, gym' } });
    fireEvent.keyDown(keywords, { key: 'Enter' });
    expect(screen.getByRole('button', { name: 'Remove fireplace' })).toBeTruthy();
    expect(chip(/More Filters · 5/)).toBeTruthy();
  });

  it('adds living rooms and kitchens to Beds & baths', () => {
    render(<Harness />);
    fireEvent.click(chip(/^Beds & baths$/));
    const living = screen.getByRole('group', { name: 'Living Rooms' });
    fireEvent.click(within(living).getByRole('button', { name: '2+' }));
    expect(chip(/Beds & baths: 2\+ living/)).toBeTruthy();
  });
});
