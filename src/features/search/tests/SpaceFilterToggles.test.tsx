import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SpaceFilterToggles, type SpaceFilterTogglesProps } from '../presentation/components/results/filters/SpaceFilterToggles';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? key,
  }),
  initReactI18next: { type: '3rdParty', init: () => {} },
}));

type Spaces = SpaceFilterTogglesProps['filters'];

const Harness: React.FC<{ initial: Spaces; onChange: (f: Spaces) => void }> = ({ initial, onChange }) => {
  const [filters, setFilters] = useState<Spaces>(initial);
  return (
    <SpaceFilterToggles
      filters={filters}
      onFilterChange={(key, value) => {
        const next = { ...filters, [key]: value };
        setFilters(next);
        onChange(next);
      }}
    />
  );
};

const group = (name: RegExp) => screen.getByRole('group', { name });
const choice = (groupName: RegExp, option: RegExp) =>
  Array.from(group(groupName).querySelectorAll('button')).find((b) => option.test(b.textContent ?? ''))!;

describe('SpaceFilterToggles', () => {
  it('offers balcony, terrace and basement, each set to "any" by default', () => {
    render(<Harness initial={{ hasBalcony: null }} onChange={() => {}} />);
    for (const name of [/balcony/i, /terrace/i, /basement/i]) {
      expect(choice(name, /any/i)).toHaveAttribute('aria-pressed', 'true');
    }
  });

  it('asks for listings with a terrace and a basement', () => {
    const onChange = vi.fn();
    render(<Harness initial={{ hasBalcony: null }} onChange={onChange} />);
    fireEvent.click(choice(/terrace/i, /yes/i));
    fireEvent.click(choice(/basement/i, /yes/i));
    expect(onChange).toHaveBeenLastCalledWith({ hasBalcony: null, hasTerrace: true, hasBasement: true });
    expect(choice(/terrace/i, /yes/i)).toHaveAttribute('aria-pressed', 'true');
  });

  it('lets a choice be undone back to "any"', () => {
    const onChange = vi.fn();
    render(<Harness initial={{ hasBalcony: true, hasTerrace: false }} onChange={onChange} />);
    expect(choice(/terrace/i, /no/i)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(choice(/terrace/i, /any/i));
    expect(onChange).toHaveBeenLastCalledWith({ hasBalcony: true, hasTerrace: null });
  });
});
