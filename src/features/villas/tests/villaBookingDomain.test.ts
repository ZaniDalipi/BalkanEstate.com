import { describe, expect, it } from 'vitest';
import {
  addDaysISO, blankBookingForm, bookingEstimate, bookingInquiryMessage, bookingProblem,
  checkOutAfter, isBookingForRent, nightsBetween,
} from '../domain/villaBooking';

const t = (_key: string, fallback: string) => fallback;
const form = (over = {}) => ({ ...blankBookingForm('Ana Hoxha', 'ana@example.com', '+355691234567'), ...over });

describe('villaBooking domain', () => {
  it('counts nights and adds days', () => {
    expect(nightsBetween('2027-07-01', '2027-07-04')).toBe(3);
    expect(nightsBetween('2027-07-04', '2027-07-01')).toBe(0);
    expect(nightsBetween('', '2027-07-01')).toBe(0);
    expect(addDaysISO('2027-12-31', 1)).toBe('2028-01-01');
  });

  it('pushes the check-out only when it is no longer after the check-in', () => {
    expect(checkOutAfter('2027-07-05', '2027-07-04')).toBe('2027-07-06');
    expect(checkOutAfter('2027-07-01', '2027-07-04')).toBeNull();
    expect(checkOutAfter('2027-07-01', '')).toBeNull();
  });

  it('estimates only a listed price with nights', () => {
    expect(bookingEstimate({ price: 400 }, 3)).toBe(1200);
    expect(bookingEstimate({ price: 400, isNegotiable: true }, 3)).toBe(0);
    expect(bookingEstimate({ price: 0 }, 3)).toBe(0);
    expect(bookingEstimate({ price: 400 }, 0)).toBe(0);
  });

  it('treats everything but a sale as a stay', () => {
    expect(isBookingForRent({ listingType: 'sale' })).toBe(false);
    expect(isBookingForRent({ listingType: 'rent' })).toBe(true);
  });

  it('reports the date problem for a stay but not for a sale enquiry', () => {
    expect(bookingProblem(form(), true, 0, t)).toMatch(/valid check-in/);
    expect(bookingProblem(form(), false, 0, t)).toBeNull();
    expect(bookingProblem(form({ email: 'nope' }), false, 0, t)).toBeTruthy();
  });

  it('writes the inquiry the host receives', () => {
    const stay = form({ checkIn: '2027-07-01', checkOut: '2027-07-04', guests: 4, notes: '  late arrival ' });
    expect(bookingInquiryMessage({ propertyId: 'BE-77', title: 'Sea Villa' }, stay, true, 3, t)).toBe([
      '★ LUXURY VILLA BOOKING REQUEST', '[BE-77 - Sea Villa]',
      'Check-in: 2027-07-01', 'Check-out: 2027-07-04', 'Nights: 3', 'Guests: 4',
      'Please call the guest at: +355691234567', 'Notes: late arrival',
    ].join('\n'));
    expect(bookingInquiryMessage({ title: 'Sea Villa' }, form(), false, 0, t)).toBe(
      '★ LUXURY VILLA SALE ENQUIRY\n[Sea Villa]\nPlease call the guest at: +355691234567',
    );
  });
});
