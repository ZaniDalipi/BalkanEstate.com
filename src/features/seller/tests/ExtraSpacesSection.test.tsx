import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@/src/tests/test-utils';
import { ExtraSpacesSection } from '../presentation/components/ExtraSpacesSection';
import { initialListingData, type ListingData } from '../domain/listingForm';
import type { FieldErrors } from '../domain/listingValidation';

// The English defaults, with {{values}} filled in, so the test reads the
// form as a seller does ("Terrace 2"), not as translation keys.
vi.mock('react-i18next', () => {
  const t = (key: string, option?: string | { defaultValue?: string } & Record<string, unknown>) => {
    if (typeof option === 'string') return option;
    const text = option?.defaultValue ?? key;
    return text.replace(/{{(\w+)}}/g, (_, name: string) => String(option?.[name] ?? ''));
  };
  return { useTranslation: () => ({ t, i18n: { language: 'en' } }) };
});

let latest: ListingData = initialListingData;

const Harness: React.FC<{ start: Partial<ListingData>; errors?: FieldErrors }> = ({ start, errors = {} }) => {
  const [data, setData] = useState<ListingData>({ ...initialListingData, ...start });
  latest = data;
  return <ExtraSpacesSection listingData={data} setListingData={setData} fieldErrors={errors} />;
};

/** The card of one kind, found by its question. */
const card = (label: RegExp) => screen.getByText(label).closest('div') as HTMLElement;

describe('ExtraSpacesSection', () => {
  it('adds terraces one by one, named or numbered, and keeps the totals in step', () => {
    render(<Harness start={{ propertyType: 'apartment' }} />);
    const terrace = card(/^Terrace$/);

    fireEvent.click(within(terrace).getByRole('radio', { name: /Has a terrace/ }));
    fireEvent.click(within(terrace).getByRole('button', { name: /Add terrace/ }));

    const names = within(terrace).getAllByRole('textbox');
    expect(names[0]).toHaveAttribute('placeholder', 'Terrace 1');
    expect(names[1]).toHaveAttribute('placeholder', 'Terrace 2');

    fireEvent.change(names[0], { target: { value: 'Rooftop' } });
    const areas = within(terrace).getAllByRole('spinbutton');
    fireEvent.change(areas[0], { target: { value: '24.5' } });
    fireEvent.change(areas[1], { target: { value: '10' } });

    expect(latest.terraces).toBe(2);
    expect(latest.terraceArea).toBe(34.5);
    expect(latest.spaceItems.filter((item) => item.kind === 'terrace').map((item) => item.name)).toEqual(['Rooftop', '']);
  });

  it('removes one space by its name', () => {
    render(<Harness start={{ propertyType: 'apartment', balconies: 2 }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Balcony 1' }));
    expect(latest.balconies).toBe(1);
    expect(screen.queryByRole('button', { name: 'Remove Balcony 2' })).not.toBeInTheDocument();
  });

  it('opens a saved basement as one row per room, and clears it when switched off', () => {
    render(<Harness start={{ propertyType: 'house', basementRooms: 2, basementArea: 40 }} />);
    const basement = card(/^Basement$/);
    expect(within(basement).getAllByRole('spinbutton').map((input) => (input as HTMLInputElement).value)).toEqual(['20', '20']);

    fireEvent.click(within(basement).getByRole('radio', { name: /No basement/ }));
    expect(latest.basementRooms).toBe(0);
    expect(latest.basementArea).toBe(0);
  });

  it('lists parking spots separately on premises, and asks nothing about balconies', () => {
    render(<Harness start={{ propertyType: 'commercial' }} />);
    expect(screen.queryByText(/^Balcony$/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Has parking/ }));
    fireEvent.click(screen.getByRole('button', { name: /Add parking spot/ }));
    expect(latest.parking_spots).toBe(2);
    expect(screen.getAllByPlaceholderText(/Parking spot \d/)).toHaveLength(2);
  });

  it('shows a row\'s error next to it', () => {
    render(<Harness start={{ propertyType: 'apartment', terraces: 1 }} errors={{ 'spaceItem-terrace-0': 'Use at most 40 characters.' }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Use at most 40 characters.');
  });

  it('renders nothing for a plot of land', () => {
    const { container } = render(<Harness start={{ propertyType: 'land' }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
