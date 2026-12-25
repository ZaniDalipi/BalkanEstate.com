import React from 'react';
import { useTranslation } from 'react-i18next';
import { typeLabel, type TranslateFn } from '@/shared/constants/propertyTypes';
import { typeHasAttribute } from '@/shared/property/typeAttributes';
import type { Property } from '@/src/shared/types/models';
import { formatPrice } from '@/src/shared/utils/currency';
import { formatCityPlace } from '@/shared/geo';
import type { PopupPriceInfo, PopupArea } from './popupTypes';

/** The promoted popup's price, type, title, place and specs. */
export const PromotedPopupDetails: React.FC<{
  property: Property;
  priceInfo: PopupPriceInfo;
  isRental: boolean;
  area: PopupArea;
}> = ({ property, priceInfo, isRental, area }) => {
  const { t } = useTranslation(['property', 'common']);
  return (
    <div className="p-2">
      {/* Price row */}
      <div className="flex items-center justify-between mb-1.5">
        <span className={`font-bold px-2 py-0.5 rounded-md text-sm shadow-sm text-white ${
              priceInfo.hasReduction
                ? 'bg-green-600'
                : 'bg-primary'
            }`}>
          {formatPrice(priceInfo.currentPrice, property.country)}
          {isRental && <span className="text-[9px] font-normal opacity-80">/{property.rentPeriod === 'weekly' ? t('common:wk', 'wk') : property.rentPeriod === 'daily' ? t('common:day', 'day') : t('common:mo', 'mo')}</span>}
        </span>
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600">
          {typeLabel(property.propertyType, t as TranslateFn)}
        </span>
      </div>

      {/* Title */}
      {property.title && (
        <p className="font-semibold text-xs text-neutral-800 mb-1 line-clamp-1">
          {property.title}
        </p>
      )}

      {/* Location */}
      <p className="text-[10px] text-neutral-500 mb-1.5 line-clamp-1">
        {formatCityPlace(property.city, property.country).full}
      </p>

      {/* Property stats - compact */}
      {property.propertyType === 'land' ? (
        <div className="flex items-center gap-2 text-[10px] text-neutral-600 mb-1.5">
          {area && <span className="font-semibold">{area.value.toLocaleString()} m²</span>}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-[10px] text-neutral-600 mb-1.5">
          {typeHasAttribute(property.propertyType, 'beds') && (
            <span><b>{property.beds ?? 0}</b> {t('map.popup.bed')}</span>
          )}
          {typeHasAttribute(property.propertyType, 'baths') && (
            <span><b>{property.baths ?? 0}</b> {t('map.popup.bath')}</span>
          )}
          {area && <span><b>{area.value.toLocaleString()}</b> m²</span>}
        </div>
      )}

      {/* CTA */}
      <div className="text-center py-1.5 rounded-lg bg-primary/10">
        <span className="text-[10px] font-semibold text-primary">{t('map.clickForDetails')}</span>
      </div>
    </div>
  );
};
