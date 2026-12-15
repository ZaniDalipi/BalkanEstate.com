/**
 * The balcony, terrace and basement switches of the search filters: each offers no / any / yes,
 * shows the current choice, and a search saved before terrace and basement existed reads as "any".
 */
import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { initialFilters, type Filters } from '@/types';
import { AmenitySwitches } from '../presentation/components/results/filters/AmenityFilters';

const Harness: React.FC<{ initial: Filters; onChange: (key: keyof Filters, value: unknown) => void }> = ({ initial, onChange }) => {
  const [filters, setFilters] = useState(initial);
  return (
    <AmenitySwitches
      filters={filters}
      onFilterChange={(key, value) => {
        setFilters((f) => ({ ...f, [key]: value }));
        onChange(key, value);
      }}
    />
  );
};

const choice = (space: RegExp, option: RegExp) =>
  within(screen.getByRole('group', { name: space })).getByRole('button', { name: option });

describe('balcony, terrace and basement switches', () => {
  it('are offered, each set to "any" by default', () => {
    render(<Harness initial={initialFilters} onChange={() => {}} />);
    for (const space of [/balcony/i, /terrace/i, /basement/i]) {
      expect(choice(space, /any/i)).toHaveAttribute('aria-pressed', 'true');
    }
  });

  it('ask for listings with a terrace and a basement', () => {
    const onChange = vi.fn();
    render(<Harness initial={initialFilters} onChange={onChange} />);
    fireEvent.click(choice(/terrace/i, /yes/i));
    expect(onChange).toHaveBeenLastCalledWith('hasTerrace', true);
    fireEvent.click(choice(/basement/i, /yes/i));
    expect(onChange).toHaveBeenLastCalledWith('hasBasement', true);
    expect(choice(/terrace/i, /yes/i)).toHaveAttribute('aria-pressed', 'true');
  });

  it('read a search saved before terrace and basement existed as "any", and can set them', () => {
    const { hasTerrace: _t, hasBasement: _b, ...older } = initialFilters;
    const onChange = vi.fn();
    render(<Harness initial={older as Filters} onChange={onChange} />);
    expect(choice(/terrace/i, /any/i)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(choice(/basement/i, /no/i));
    expect(onChange).toHaveBeenLastCalledWith('hasBasement', false);
  });
});
