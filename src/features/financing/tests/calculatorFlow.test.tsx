import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ListingFinancing from '../presentation/components/ListingFinancing';

const trackEvent = vi.fn();
vi.mock('@/src/shared/components/marketing', () => ({ trackEvent: (...a: unknown[]) => trackEvent(...a) }));

// i18n is mocked in tests: t() returns the key, so text assertions use keys.
const listing = { id: 'p1', price: 132000, currency: 'EUR', isNegotiable: false, country: 'North Macedonia' };
const priceInput = () => screen.getByLabelText('financing.price.label') as HTMLInputElement;
const downInput = () => screen.getByLabelText('financing.down.label') as HTMLInputElement;
const rateInput = () => screen.getByLabelText('financing.rate.label') as HTMLInputElement;

beforeEach(() => { trackEvent.mockClear(); window.localStorage.clear(); });

describe('ListingFinancing — simple mode', () => {
  it('starts from the listing price and shows the reference result in EUR', () => {
    render(<ListingFinancing listing={listing} />);
    // Amounts read with grouping while not being edited; the raw digits come back on focus.
    expect(priceInput().value).toBe('132,000');
    fireEvent.focus(priceInput());
    expect(priceInput().value).toBe('132000');
    fireEvent.blur(priceInput());
    expect(screen.getByText('€512')).toBeInTheDocument();
    expect(screen.getByText('€511.82')).toBeInTheDocument();
    for (const v of ['€105,600', '€153,546', '€179,946']) expect(screen.getAllByText(v).length).toBeGreaterThan(0);
    expect(screen.getAllByText('€47,946').length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  });

  it('asks for a price when the listing is negotiable, then calculates', async () => {
    render(<ListingFinancing listing={{ ...listing, isNegotiable: true }} />);
    expect(priceInput().value).toBe('');
    expect(screen.getByText('financing.price.negotiable')).toBeInTheDocument();
    expect(screen.getByText('financing.results.incomplete')).toBeInTheDocument();
    await userEvent.type(priceInput(), '132.000');
    expect(screen.getByText('€512')).toBeInTheDocument();
  });

  it('never relabels a non-EUR price', () => {
    render(<ListingFinancing listing={{ ...listing, price: 8_000_000, currency: 'MKD' }} />);
    expect(priceInput().value).toBe('');
    expect(screen.getByText('financing.price.nonEur')).toBeInTheDocument();
  });

  it('accepts a decimal comma and shows field errors next to the field', async () => {
    render(<ListingFinancing listing={listing} />);
    await userEvent.clear(rateInput());
    await userEvent.type(rateInput(), 'abc');
    expect(screen.getByRole('alert')).toHaveTextContent('financing.errors.notANumber');
    expect(rateInput()).toHaveAttribute('aria-invalid', 'true');
    await userEvent.clear(rateInput());
    await userEvent.type(rateInput(), '3,2');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('€512')).toBeInTheDocument();
  });

  it('keeps % and € in step for the own money', async () => {
    render(<ListingFinancing listing={listing} />);
    fireEvent.click(screen.getByRole('button', { name: 'financing.down.asAmount' }));
    expect(downInput().value).toBe('26,400');
    await userEvent.clear(downInput());
    await userEvent.type(downInput(), '66000');
    // The chip and the synced value under the field.
    expect(screen.getAllByText('50%')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'financing.down.asPercent' }));
    expect(downInput().value).toBe('50');
  });

  it('shows "no bank loan required" at 100% and an own-money error above the price', async () => {
    render(<ListingFinancing listing={listing} />);
    fireEvent.click(screen.getByRole('button', { name: '100%' }));
    expect((await screen.findAllByText('financing.down.noLoan')).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'financing.down.asAmount' }));
    await userEvent.clear(downInput());
    await userEvent.type(downInput(), '200000');
    expect(screen.getByRole('alert')).toHaveTextContent('financing.errors.downAbovePrice');
  });

  it('changes the period with a quick selection (after a brief refresh)', async () => {
    render(<ListingFinancing listing={listing} />);
    fireEvent.click(screen.getByRole('button', { name: '15 financing.term.yearsShort' }));
    expect(await screen.findByText('€739', {}, { timeout: 1500 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '15 financing.term.yearsShort' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('resets to the listing price', async () => {
    render(<ListingFinancing listing={listing} />);
    await userEvent.clear(priceInput());
    await userEvent.type(priceInput(), '200000');
    fireEvent.click(screen.getByRole('button', { name: 'financing.actions.reset' }));
    expect(priceInput().value).toBe('132000');
  });

  it('starts again from the new price when the property changes', () => {
    const { rerender } = render(<ListingFinancing listing={listing} />);
    rerender(<ListingFinancing listing={{ ...listing, id: 'p2', price: 250000 }} />);
    expect(priceInput().value).toBe('250,000');
  });

  it('keeps EUR whatever the country, with a currency note only outside the euro', () => {
    const { unmount } = render(<ListingFinancing listing={listing} />);
    expect(screen.getByText('financing.country.currency')).toBeInTheDocument();
    expect(screen.getByText('€512')).toBeInTheDocument();
    unmount();
    render(<ListingFinancing listing={{ ...listing, country: 'Greece' }} />);
    expect(screen.queryByText('financing.country.currency')).toBeNull();
    expect(screen.getByText('€512')).toBeInTheDocument();
  });

  it('sends analytics without amounts', () => {
    render(<ListingFinancing listing={listing} />);
    expect(trackEvent).toHaveBeenCalledWith('mortgage_calculator_opened', { surface: 'listing', country: 'MK' });
    for (const [, params] of trackEvent.mock.calls) expect(JSON.stringify(params)).not.toMatch(/\d{3,}/);
  });
});
