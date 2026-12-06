import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { rentalDateLocale } from '../../components/card/rentalDateLocale';

const BAR_STYLE = { paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0.75rem))' };

interface StatusBannersProps {
  property: Property;
  /** The status shown, which follows the owner's rented/available switch at once. */
  localStatus: string | undefined;
}

/** The full-width "sold" and "rented (until …)" bars above the header. */
const StatusBanners: React.FC<StatusBannersProps> = ({ property, localStatus }) => {
  const { t, i18n } = useTranslation('property');
  const rentedBanner = t('property:status.rentedBanner', 'This property has been rented');

  return (
    <>
      {property.status === 'sold' && (
        <div className="bg-gradient-to-r from-red-600 to-red-700 text-white py-3 px-4" style={BAR_STYLE}>
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-3">
            <SoftIcon name="check" className="w-6 h-6 flex-shrink-0" />
            <span className="font-semibold text-sm md:text-base">{t('property:status.soldBanner', 'This property has been sold')}</span>
          </div>
        </div>
      )}

      {localStatus === 'rented' && (
        <div className="bg-gradient-to-r from-orange-500 to-amber-600 text-white py-3 px-4" style={BAR_STYLE}>
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-3">
            <SoftIcon name="key" className="w-6 h-6 flex-shrink-0" />
            <span className="font-semibold text-sm md:text-base">
              {property.rentedUntil ? (
                <>
                  {rentedBanner}
                  {' — '}
                  {t('property:status.rentedUntil', {
                    date: new Date(property.rentedUntil).toLocaleDateString(rentalDateLocale(i18n.language), { day: 'numeric', month: 'long', year: 'numeric' }),
                    defaultValue: `Available from {{date}}`,
                  })}
                </>
              ) : rentedBanner}
            </span>
          </div>
        </div>
      )}
    </>
  );
};

export default StatusBanners;
