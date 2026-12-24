import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { formatPrice } from '@/src/shared/utils/currency';
import { addDaysISO, MAX_GUESTS, todayISO } from '../../../domain/villaBooking';
import type { VillaBookingState } from '../../hooks/booking/useVillaBooking';
import { BOOKING_INPUT, BOOKING_LABEL } from './bookingStyles';

interface Props { b: VillaBookingState; property: Property }

/** Check-in, check-out, guests, and the nights with the price estimate. Rentals only. */
const BookingStayFields: React.FC<Props> = ({ b, property }) => {
  const { t } = useTranslation(['villas']);
  const { form, nights } = b;
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={BOOKING_LABEL} htmlFor="vbk-in">{t('villas:booking.checkIn', 'Check-in')} *</label>
          <input
            id="vbk-in" type="date" className={BOOKING_INPUT}
            min={todayISO()}
            value={form.checkIn}
            onChange={(e) => b.setCheckIn(e.target.value)}
            required
          />
        </div>
        <div>
          <label className={BOOKING_LABEL} htmlFor="vbk-out">{t('villas:booking.checkOut', 'Check-out')} *</label>
          <input
            id="vbk-out" type="date" className={BOOKING_INPUT}
            min={form.checkIn ? addDaysISO(form.checkIn, 1) : addDaysISO(todayISO(), 1)}
            value={form.checkOut}
            onChange={(e) => b.update('checkOut', e.target.value)}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 items-end">
        <div>
          <label className={BOOKING_LABEL} htmlFor="vbk-guests">{t('villas:booking.guests', 'Guests')} *</label>
          <select id="vbk-guests" className={BOOKING_INPUT} value={form.guests}
                  onChange={(e) => b.update('guests', Number(e.target.value))}>
            {Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map(n => (
              <option key={n} value={n}>{n} {n === 1 ? t('villas:booking.guest', 'guest') : t('villas:booking.guestsPlural', 'guests')}</option>
            ))}
          </select>
        </div>
        <div className="text-right">
          {nights > 0 && (
            <p className="text-xs text-neutral-500">
              {nights} {nights === 1 ? t('villas:booking.night', 'night') : t('villas:booking.nightsPlural', 'nights')}
              {b.showEstimate && (
                <span className="block text-sm font-bold text-neutral-800">
                  ≈ {formatPrice(b.estimateTotal, property.country)}
                </span>
              )}
            </p>
          )}
        </div>
      </div>
      {b.showEstimate && (
        <p className="-mt-2 text-[11px] text-neutral-400">
          {t('villas:booking.estimateNote', 'Estimate only — the host confirms the final price when they call.')}
        </p>
      )}
    </>
  );
};

export default BookingStayFields;
