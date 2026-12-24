import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@/src/tests/test-utils';
import { SpaceItemsList } from '@/src/features/property-details/presentation/components/listing/SpaceItemsList';

vi.mock('react-i18next', () => {
  const t = (key: string, option?: string | { defaultValue?: string } & Record<string, unknown>) => {
    if (typeof option === 'string') return option;
    const text = option?.defaultValue ?? key;
    return text.replace(/{{(\w+)}}/g, (_, name: string) => String(option?.[name] ?? ''));
  };
  return { useTranslation: () => ({ t, i18n: { language: 'en' } }) };
});

describe('SpaceItemsList', () => {
  it('groups the spaces by kind, each card with its count, total and named or numbered spaces', () => {
    render(
      <SpaceItemsList
        items={[
          { kind: 'parking', name: 'Behind', area: 5 },
          { kind: 'terrace', name: 'Rooftop', area: 30 },
          { kind: 'terrace', area: 12 },
        ]}
      />,
    );
    const cards = screen.getAllByRole('listitem').filter((item) => item.parentElement?.tagName === 'UL' && item.querySelector('ul'));
    expect(cards).toHaveLength(2);

    const [terraces, parking] = cards;
    expect(terraces).toHaveTextContent('Terraces');
    expect(terraces).toHaveTextContent('42 m² in total');
    expect(within(terraces).getAllByRole('listitem').map((row) => row.textContent)).toEqual(['Rooftop30 m²', 'Terrace 212 m²']);
    expect(parking).toHaveTextContent('Parking');
    expect(within(parking).getAllByRole('listitem').map((row) => row.textContent)).toEqual(['Behind5 m²']);
  });

  it('shows nothing when the items say no more than the counts do', () => {
    const { container } = render(<SpaceItemsList items={[{ kind: 'balcony' }, { kind: 'balcony' }]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
