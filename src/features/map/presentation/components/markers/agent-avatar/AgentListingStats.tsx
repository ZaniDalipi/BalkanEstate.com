import React from 'react';
import { useTranslation } from 'react-i18next';
import type { HighlightedProperty } from '../../../context/HighlightedPropertiesContext';

/** Beds, baths, living rooms and area. */
export const AgentListingStats: React.FC<{ property: HighlightedProperty }> = ({ property }) => {
  const { t } = useTranslation(['property']);
  return (
    <div className="grid grid-cols-4 gap-1 sm:gap-1.5 mb-1.5 sm:mb-2">
      <div className="text-center bg-gray-50 rounded py-1 sm:py-1.5">
        <div className="font-bold text-gray-900 text-[10px] sm:text-xs">{property.beds}</div>
        <div className="text-[7px] sm:text-[9px] text-gray-500">{t('property:map.beds')}</div>
      </div>
      <div className="text-center bg-gray-50 rounded py-1 sm:py-1.5">
        <div className="font-bold text-gray-900 text-[10px] sm:text-xs">{property.baths}</div>
        <div className="text-[7px] sm:text-[9px] text-gray-500">{t('property:map.baths')}</div>
      </div>
      <div className="text-center bg-gray-50 rounded py-1 sm:py-1.5">
        <div className="font-bold text-gray-900 text-[10px] sm:text-xs">{property.livingRooms || '-'}</div>
        <div className="text-[7px] sm:text-[9px] text-gray-500">{t('property:map.living')}</div>
      </div>
      <div className="text-center bg-gray-50 rounded py-1 sm:py-1.5 border border-gray-200">
        <div className="font-bold text-gray-900 text-[10px] sm:text-xs">{property.sqft}</div>
        <div className="text-[7px] sm:text-[9px] text-gray-500">{t('property:map.area')}</div>
      </div>
    </div>
  );
};
