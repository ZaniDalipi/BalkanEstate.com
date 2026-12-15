import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import BookingDisclaimer from './BookingDisclaimer';
import { BOOKING_PRIMARY_BUTTON_STYLE } from './bookingStyles';

interface Props { isForRent: boolean; phone: string; onClose: () => void }

/** Sent: the host calls back on the given number. */
const BookingSuccess: React.FC<Props> = ({ isForRent, phone, onClose }) => {
  const { t } = useTranslation(['villas', 'common']);
  return (
    <div className="text-center py-6">
      <SoftIcon name="phone" className="mx-auto h-14 w-14 mb-4" />
      <h3 className="text-[20px] font-semibold text-neutral-900 tracking-[-0.02em] mb-1.5">
        {isForRent ? t('villas:booking.successTitle', 'Booking request sent') : t('villas:booking.enquirySuccessTitle', 'Enquiry sent')}
      </h3>
      <p className="text-neutral-500 mb-6 text-[14px] leading-relaxed max-w-[320px] mx-auto">
        {isForRent
          ? t('villas:booking.successBody', 'The villa host will call you on {{phone}} to confirm availability and arrange your stay.', { phone })
          : t('villas:booking.enquirySuccessBody', 'The villa owner will call you on {{phone}} with the details and to arrange a viewing.', { phone })}
      </p>
      <button
        onClick={onClose}
        className="w-full py-3.5 rounded-2xl font-semibold text-[16px] text-white transition-transform active:scale-[0.98]"
        style={BOOKING_PRIMARY_BUTTON_STYLE}
      >
        {t('common:done', 'Done')}
      </button>
      <div className="text-left mt-5 pt-4 border-t border-black/[0.06]"><BookingDisclaimer /></div>
    </div>
  );
};

export default BookingSuccess;
