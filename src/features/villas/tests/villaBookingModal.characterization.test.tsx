/**
 * Characterization tests for VillaBookingModal, written before the P3-B6d split and kept
 * unchanged after it: nights and the price estimate, the field checks, the inquiry message the
 * host receives (rent: dates, nights, guests; sale: an enquiry without dates), the success view,
 * and Escape.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';
import { formatPrice } from '@/src/shared/utils/currency';

const h = vi.hoisted(() => ({ send: vi.fn() }));

vi.mock('@/src/features/inquiries', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  sendPropertyInquiry: (...a: unknown[]) => h.send(...a),
}));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: null } }) }));

const translate = (key: string, fallback?: unknown, opts?: Record<string, unknown>) => {
  const text = typeof fallback === 'string' ? fallback : key;
  const vars = (typeof fallback === 'object' ? fallback : opts) as Record<string, unknown> | undefined;
  return vars ? text.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? '')) : text;
};
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: translate, i18n: { language: 'en' } }) }));

import VillaBookingModal from '../presentation/components/VillaBookingModal';

const villa = (overrides: Partial<Property> = {}) => ({
  id: 'v1', propertyId: 'BE-77', title: 'Sea Villa', city: 'Budva', country: 'Montenegro',
  price: 400, listingType: 'rent', propertyType: 'luxury-villa', images: [], ...overrides,
}) as unknown as Property;

beforeEach(() => {
  h.send.mockReset().mockResolvedValue({});
  localStorage.clear();
});

const open = (p: Property) => {
  const onClose = vi.fn();
  render(<VillaBookingModal property={p} isOpen onClose={onClose} defaultName="Ana Hoxha" defaultEmail="ana@example.com" defaultPhone="+355691234567" />);
  return { onClose };
};
const setValue = (id: string, value: string) => fireEvent.change(document.getElementById(id)!, { target: { value } });

describe('VillaBookingModal', () => {
  it('counts the nights and estimates the stay', () => {
    open(villa());
    setValue('vbk-in', '2027-07-01');
    setValue('vbk-out', '2027-07-04');
    expect(screen.getByText(/3 nights/)).toBeTruthy();
    expect(screen.getByText(`≈ ${formatPrice(1200, 'Montenegro')}`.replace(/\s+/g, ' '))).toBeTruthy();
  });

  it('refuses a stay without valid dates', async () => {
    open(villa());
    setValue('vbk-in', '2027-07-04');
    setValue('vbk-out', '2027-07-01');
    // The browser's own check (check-out before its `min`) stops the button first…
    fireEvent.click(screen.getByRole('button', { name: 'Request booking' }));
    expect(h.send).not.toHaveBeenCalled();
    // …and the form's own check says why when the submit gets through anyway.
    fireEvent.submit(document.getElementById('vbk-in')!.closest('form')!);
    expect(await screen.findByText('Please choose valid check-in and check-out dates.')).toBeTruthy();
    expect(h.send).not.toHaveBeenCalled();
  });

  it('sends the host a booking request with the stay, then says who will call', async () => {
    open(villa());
    setValue('vbk-in', '2027-07-01');
    setValue('vbk-out', '2027-07-04');
    setValue('vbk-guests', '4');
    setValue('vbk-notes', '  Late arrival  ');
    fireEvent.click(screen.getByRole('button', { name: 'Request booking' }));
    await screen.findByText('Booking request sent');
    expect(h.send).toHaveBeenCalledWith({
      propertyId: 'v1', buyerName: 'Ana Hoxha', buyerEmail: 'ana@example.com', buyerPhone: '+355691234567',
      message: [
        '★ LUXURY VILLA BOOKING REQUEST', '[BE-77 - Sea Villa]',
        'Check-in: 2027-07-01', 'Check-out: 2027-07-04', 'Nights: 3', 'Guests: 4',
        'Please call the guest at: +355691234567', 'Notes: Late arrival',
      ].join('\n'),
    });
  });

  it('a villa for sale is an enquiry without dates', async () => {
    open(villa({ listingType: 'sale' } as Partial<Property>));
    expect(document.getElementById('vbk-in')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Request Details' }));
    await screen.findByText('Enquiry sent');
    expect(h.send.mock.calls[0][0].message).toBe(['★ LUXURY VILLA SALE ENQUIRY', '[BE-77 - Sea Villa]', 'Please call the guest at: +355691234567'].join('\n'));
  });

  it('shows why sending failed, and closes on Escape', async () => {
    h.send.mockRejectedValue(new Error('Too many requests'));
    const { onClose } = open(villa({ listingType: 'sale' } as Partial<Property>));
    fireEvent.click(screen.getByRole('button', { name: 'Request Details' }));
    expect(await screen.findByText('Too many requests')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
