import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { luxuryAmenityChips } from './luxuryDisplay';

/** A luxury villa's amenity chips and its check-in, cleaning fee and cancellation strip. */
const LuxuryExtras: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['property', 'rental']);
  const chips = luxuryAmenityChips(property, t);
  const cleaningFee = property.cleaningFee ?? 0;
  const hasStrip = !!(property.checkInTime || cleaningFee > 0 || property.cancellationPolicy);

  return (
    <>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {chips.map(chip => (
            <span key={chip.label} className="inline-flex items-center gap-1 px-2 py-[3px] rounded-full text-[10px] font-medium bg-[#FFA500]/10 text-[#0252CD] border border-[#FFA500]/20">
              <SoftIcon name={chip.icon} className="w-3.5 h-3.5" />
              {chip.label}
            </span>
          ))}
        </div>
      )}

      {hasStrip && (
        <div className="flex items-center gap-2.5 mt-2.5 px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-100">
          {property.checkInTime && (
            <div className="flex items-center gap-1 text-[10px] text-gray-500">
              <SoftIcon name="clock" className="w-4 h-4 flex-shrink-0" />
              <span>{property.checkInTime}{property.checkOutTime ? `–${property.checkOutTime}` : ''}</span>
            </div>
          )}
          {cleaningFee > 0 && (
            <>
              {property.checkInTime && <span className="text-gray-200">·</span>}
              <div className="flex items-center gap-1 text-[10px] text-gray-500">
                <SoftIcon name="cash" className="w-4 h-4 flex-shrink-0" />
                <span>+€{property.cleaningFee} {t('rental:details.cleaningFee', 'cleaning')}</span>
              </div>
            </>
          )}
          {property.cancellationPolicy && (
            <>
              <span className="text-gray-200">·</span>
              <span className="text-[10px] text-gray-500 capitalize">{property.cancellationPolicy}</span>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default LuxuryExtras;
