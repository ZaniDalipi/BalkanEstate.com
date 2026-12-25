import React from 'react';
import { useTranslation } from 'react-i18next';
import { rentalDateLocale } from '../../card/rentalDateLocale';

/** "Available from …" while a rental is taken. */
export const RentedNotice: React.FC<{ rentedUntil: string | number | Date }> = ({ rentedUntil }) => {
  const { t, i18n } = useTranslation(['property', 'rental', 'common']);
  return (
    <div className="w-full p-3 bg-orange-50 border border-orange-200 rounded-xl text-center mb-1">
      <p className="text-xs font-semibold text-orange-700">
        {t('rental:status.availableFromNotice', { date: new Date(rentedUntil).toLocaleDateString(rentalDateLocale(i18n.language), { day: 'numeric', month: 'long', year: 'numeric' }) })}
      </p>
      <p className="text-[10px] text-orange-600 mt-0.5">{t('rental:status.inquireAvailability')}</p>
    </div>
  );
};
