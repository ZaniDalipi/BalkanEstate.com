import React from 'react';
import { useTranslation } from 'react-i18next';

/** Liability disclaimer: quiet fine print, not a loud banner. */
const BookingDisclaimer: React.FC = () => {
  const { t } = useTranslation(['villas']);
  return (
    <p className="text-[11px] leading-relaxed text-neutral-400">
      {t('villas:booking.disclaimer', 'BalkanEstate is a listings platform only. We are not a party to this booking, handle no payments, and accept no responsibility or liability for the booking, the property, your stay, payments, or any dealings between you and the host. All arrangements are made directly with the host at your own risk.')}
    </p>
  );
};

export default BookingDisclaimer;
