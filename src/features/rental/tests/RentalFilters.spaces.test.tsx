import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { initialFilters, type Filters } from '@/types';
import RentalFilters from '../presentation/components/RentalFilters';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: string | { defaultValue?: string }) =>
      (typeof opts === 'string' ? opts : opts?.defaultValue) ?? key,
  }),
  initReactI18next: { type: '3rdParty', init: () => {} },
}));

const renderFilters = (filters: Partial<Filters>, compact: boolean) => {
  const onFilterChange = vi.fn();
  render(
    <RentalFilters
      filters={{ ...initialFilters, listingType: 'rent', ...filters } as Filters}
      onFilterChange={onFilterChange}
      onSearch={() => {}}
      onReset={() => {}}
      compact={compact}
    />,
  );
  return onFilterChange;
};

describe.each([['full', false], ['compact', true]] as const)('RentalFilters (%s)', (_name, compact) => {
  it('asks for rentals with a terrace and a basement', () => {
    const onFilterChange = renderFilters({}, compact);
    fireEvent.click(screen.getByRole('checkbox', { name: /terrace/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /basement/i }));
    expect(onFilterChange).toHaveBeenCalledWith('hasTerrace', true);
    expect(onFilterChange).toHaveBeenCalledWith('hasBasement', true);
  });

  it('shows the choice as ticked and clears it back to "any"', () => {
    const onFilterChange = renderFilters({ hasTerrace: true }, compact);
    const terrace = screen.getByRole('checkbox', { name: /terrace/i });
    expect(terrace).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /basement/i })).not.toBeChecked();
    fireEvent.click(terrace);
    expect(onFilterChange).toHaveBeenCalledWith('hasTerrace', null);
  });

  it('keeps the existing checkboxes', () => {
    renderFilters({}, compact);
    for (const name of [/pets/i, /balcony/i, /elevator/i]) {
      expect(screen.getByRole('checkbox', { name })).toBeInTheDocument();
    }
  });
});
