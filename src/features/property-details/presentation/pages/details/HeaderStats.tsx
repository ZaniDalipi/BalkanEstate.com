import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { daysListed, listingAgeMessage } from '../../../domain/listingAge';

/** How long the listing has been up and how often it was viewed (hidden on phones). */
const HeaderStats: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation('property');
  const age = listingAgeMessage(daysListed(property.createdAt));
  const ageText = age ? String(t(age.key, age.values)) : null;
  if (!ageText && !property.views) return null;

  return (
    <div className="hidden sm:flex items-center gap-2 sm:gap-3 text-xs text-neutral-500">
      {ageText && (
        <span className="flex items-center gap-1">
          <SoftIcon name="clock" className="w-4 h-4" />
          <span className="whitespace-nowrap">{ageText}</span>
        </span>
      )}
      {property.views !== undefined && property.views > 0 && (
        <span className="flex items-center gap-1">
          <SoftIcon name="eye" className="w-4 h-4" />
          <span>{property.views.toLocaleString()}</span>
        </span>
      )}
    </div>
  );
};

export default HeaderStats;
