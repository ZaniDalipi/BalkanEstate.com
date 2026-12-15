import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/src/tests/test-utils';
import { SpaceItemsList } from '@/src/components/property/SpaceItemsList';

vi.mock('react-i18next', () => {
  const t = (key: string, option?: string | { defaultValue?: string } & Record<string, unknown>) => {
    if (typeof option === 'string') return option;
    const text = option?.defaultValue ?? key;
    return text.replace(/{{(\w+)}}/g, (_, name: string) => String(option?.[name] ?? ''));
  };
  return { useTranslation: () => ({ t, i18n: { language: 'en' } }) };
});

describe('SpaceItemsList', () => {
  it('shows each space by its name or its number, with its size', () => {
    render(
      <SpaceItemsList
        items={[
          { kind: 'terrace', name: 'Rooftop', area: 30 },
          { kind: 'terrace', area: 12 },
          { kind: 'parking', name: 'Garage' },
        ]}
      />,
    );
    const items = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(items).toEqual(['Rooftop· 30 m²', 'Terrace 2· 12 m²', 'Garage']);
  });

  it('shows nothing when the items say no more than the counts do', () => {
    const { container } = render(<SpaceItemsList items={[{ kind: 'balcony' }, { kind: 'balcony' }]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
