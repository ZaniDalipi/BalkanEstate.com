import React from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import type { VillaBookingState } from '../../hooks/booking/useVillaBooking';
import { BOOKING_INPUT, BOOKING_LABEL } from './bookingStyles';

/** Name, the phone the host calls, email and optional notes. */
const BookingContactFields: React.FC<{ b: VillaBookingState }> = ({ b }) => {
  const { t } = useTranslation(['villas', 'common']);
  const { form, update } = b;
  return (
    <>
      <div>
        <label className={BOOKING_LABEL} htmlFor="vbk-name">{t('villas:booking.name', 'Full name')} *</label>
        <input id="vbk-name" type="text" className={BOOKING_INPUT} value={form.name}
               onChange={(e) => update('name', e.target.value)} placeholder={t('villas:booking.namePh', 'Your full name')} required />
      </div>

      <div>
        <label className={BOOKING_LABEL}>{t('villas:booking.phone', 'Phone number')} * <span className="font-normal text-neutral-400">— {t('villas:booking.phoneHint', 'the host will call this number')}</span></label>
        <PhoneInput value={form.phone} onChange={(v) => update('phone', v)} />
      </div>

      <div>
        <label className={BOOKING_LABEL} htmlFor="vbk-email">{t('villas:booking.email', 'Email')} *</label>
        <input id="vbk-email" type="email" className={BOOKING_INPUT} value={form.email}
               onChange={(e) => update('email', e.target.value)} placeholder={t('villas:booking.emailPh', 'you@example.com')} required />
      </div>

      <div>
        <label className={BOOKING_LABEL} htmlFor="vbk-notes">{t('villas:booking.notes', 'Notes for the host')} <span className="font-normal text-neutral-400">({t('common:optional', 'optional')})</span></label>
        <textarea id="vbk-notes" rows={2} className={`${BOOKING_INPUT} resize-none`} value={form.notes}
                  onChange={(e) => update('notes', e.target.value)}
                  placeholder={t('villas:booking.notesPh', 'Arrival time, special requests…')} />
      </div>
    </>
  );
};

export default BookingContactFields;
