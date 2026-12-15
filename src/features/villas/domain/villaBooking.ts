/**
 * Rules for the villa "Request to Book" / "Request Details" form: stay dates, the price
 * estimate, the field checks and the inquiry text the host receives. Pure: the caller passes
 * its translate function so the text stays in the user's language.
 */
import type { Property } from '@/src/shared/types';
import { validateEmail, validateName, validatePhone, sanitizeText } from '@/src/shared/utils/validation';

export interface VillaBookingForm {
  checkIn: string;
  checkOut: string;
  guests: number;
  name: string;
  email: string;
  phone: string;
  notes: string;
}

/** `t(key, English fallback)` from the caller's i18n. */
export type BookingTranslate = (key: string, fallback: string) => string;

export const MAX_GUESTS = 20;

export const todayISO = (): string => new Date().toISOString().split('T')[0];

export const addDaysISO = (iso: string, days: number): string => {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export const nightsBetween = (a: string, b: string): number => {
  if (!a || !b) return 0;
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return ms > 0 ? Math.round(ms / 86_400_000) : 0;
};

/** Rentals collect stay dates and guests; for-sale villas are a details enquiry. */
export const isBookingForRent = (property: Pick<Property, 'listingType'>): boolean =>
  property.listingType !== 'sale';

export const blankBookingForm = (name: string, email: string, phone: string): VillaBookingForm => ({
  checkIn: '', checkOut: '', guests: 2, name, email, phone, notes: '',
});

/** The stay total shown as "≈ …", or 0 when the price is negotiable, missing or no nights. */
export const bookingEstimate = (property: Pick<Property, 'isNegotiable' | 'price'>, nights: number): number =>
  !property.isNegotiable && property.price > 0 && nights > 0 ? property.price * nights : 0;

/** A new check-in pushes the check-out to the next day when it would no longer be after it. */
export const checkOutAfter = (checkIn: string, checkOut: string): string | null =>
  checkOut && nightsBetween(checkIn, checkOut) <= 0 ? addDaysISO(checkIn, 1) : null;

/** The first problem with the form, in the order the user sees it, or null. */
export const bookingProblem = (
  form: VillaBookingForm,
  isForRent: boolean,
  nights: number,
  t: BookingTranslate,
): string | null => {
  const nameCheck = validateName(form.name, t('villas:booking.name', 'Full name'));
  if (!nameCheck.isValid) return nameCheck.error ?? null;
  const phoneCheck = validatePhone(form.phone);
  if (!phoneCheck.isValid) return phoneCheck.error ?? null;
  const emailCheck = validateEmail(form.email);
  if (!emailCheck.isValid) return emailCheck.error ?? null;
  if (isForRent && (!form.checkIn || !form.checkOut || nights <= 0)) {
    return t('villas:booking.errDates', 'Please choose valid check-in and check-out dates.');
  }
  return null;
};

/** The inquiry text the host or seller receives. */
export const bookingInquiryMessage = (
  property: Pick<Property, 'propertyId' | 'title'>,
  form: VillaBookingForm,
  isForRent: boolean,
  nights: number,
  t: BookingTranslate,
): string => {
  const ref = [property.propertyId, property.title].filter(Boolean).join(' - ');
  const heading = isForRent
    ? t('villas:booking.requestHeading', 'LUXURY VILLA BOOKING REQUEST')
    : t('villas:booking.enquiryHeading', 'LUXURY VILLA SALE ENQUIRY');
  const notes = form.notes.trim();
  return [
    `★ ${heading}`,
    ref ? `[${ref}]` : '',
    ...(isForRent ? [
      `${t('villas:booking.checkIn', 'Check-in')}: ${form.checkIn}`,
      `${t('villas:booking.checkOut', 'Check-out')}: ${form.checkOut}`,
      `${t('villas:booking.nights', 'Nights')}: ${nights}`,
      `${t('villas:booking.guests', 'Guests')}: ${form.guests}`,
    ] : []),
    `${t('villas:booking.callGuestAt', 'Please call the guest at')}: ${form.phone}`,
    notes ? `${t('villas:booking.notes', 'Notes')}: ${sanitizeText(notes)}` : '',
  ].filter(Boolean).join('\n');
};
