import React, { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@/src/tests/test-utils';
import { ExtraSpacesSection } from '../presentation/components/listingFields/ExtraSpacesSection';
import { initialListingData, type ListingData } from '../domain/listingForm';

let latest: ListingData = initialListingData;

const Harness: React.FC<{ start: Partial<ListingData> }> = ({ start }) => {
  const [data, setData] = useState<ListingData>({ ...initialListingData, ...start });
  latest = data;
  return <ExtraSpacesSection listingData={data} setListingData={setData} fieldErrors={{}} />;
};

/** The card of one space, found by its question. */
const card = (label: RegExp) => screen.getByText(label).closest('div') as HTMLElement;

describe('ExtraSpacesSection', () => {
  it('records a terrace with its area on an apartment', () => {
    render(<Harness start={{ propertyType: 'apartment' }} />);
    const terrace = card(/spaces\.terrace\.label|^Terrace$/);

    fireEvent.click(within(terrace).getByRole('radio', { name: /terrace\.has|Has a terrace/ }));
    const [, area] = within(terrace).getAllByRole('spinbutton');
    fireEvent.change(area, { target: { value: '24.5' } });
    fireEvent.blur(area);

    expect(latest.terraces).toBe(1);
    expect(latest.terraceArea).toBe(24.5);
  });

  it('shows the saved basement when editing, and clears it when switched off', () => {
    render(<Harness start={{ propertyType: 'house', basementRooms: 2, basementArea: 40 }} />);
    const basement = card(/spaces\.basement\.label|^Basement$/);
    expect(within(basement).getAllByRole('spinbutton')[1]).toHaveValue(40);

    fireEvent.click(within(basement).getByRole('radio', { name: /basement\.none|No basement/ }));
    expect(latest.basementRooms).toBe(0);
    expect(latest.basementArea).toBe(0);
  });

  it('asks premises about parking but not balconies', () => {
    render(<Harness start={{ propertyType: 'commercial' }} />);
    expect(screen.queryByText(/spaces\.balcony\.label|^Balcony$/)).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /parkingNone|No parking/ })).toBeInTheDocument();
  });

  it('renders nothing for a plot of land', () => {
    const { container } = render(<Harness start={{ propertyType: 'land' }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
