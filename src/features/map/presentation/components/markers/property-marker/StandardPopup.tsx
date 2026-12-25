import React from 'react';
import { useTranslation } from 'react-i18next';
import { typeLabel, type TranslateFn } from '@/shared/constants/propertyTypes';
import { typeHasAttribute } from '@/shared/property/typeAttributes';
import type { Property } from '@/src/shared/types/models';
import { formatPrice } from '@/src/shared/utils/currency';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatCityPlace } from '@/shared/geo';
import type { PopupGallery } from './usePopupGallery';
import type { PopupPriceInfo, PopupArea } from './popupTypes';

/** Standard popup - modern clean design, compact for mobile. */
export const StandardPopup: React.FC<{
  property: Property;
  onPopupClick: (id: string) => void;
  gallery: PopupGallery;
  priceInfo: PopupPriceInfo;
  isRental: boolean;
  area: PopupArea;
}> = ({ property, onPopupClick, priceInfo, isRental, area, gallery }) => {
  const { t } = useTranslation(['property', 'common']);
  const { images, imageErrors, handleImageError } = gallery;
  return (
    <div
      className="cursor-pointer rounded-xl overflow-hidden bg-white"
      style={{
        width: '180px',
        maxWidth: '180px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.08)',
      }}
      onClick={() => onPopupClick(property.id)}
    >
      {/* Image section - fixed container */}
      <div className="relative w-full" style={{ height: '100px' }}>
        <div className="absolute inset-0 overflow-hidden">
          {imageErrors.has(0) ? (
            <div className="w-full h-full bg-gradient-to-br from-neutral-100 via-neutral-200 to-neutral-300 flex items-center justify-center">
              <SoftIcon name="building" className="w-12 h-12 opacity-70" />
            </div>
          ) : (
            <img
              src={images[0]}
              alt={property.address}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={() => handleImageError(0)}
            />
          )}
        </div>
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent pointer-events-none" />

        {/* Property type badge - smaller on mobile */}
        <span className="absolute top-1.5 left-1.5 text-[9px] font-semibold px-2 py-0.5 rounded-full bg-white/95 text-neutral-700 shadow-sm z-10">
          {typeLabel(property.propertyType, t as TranslateFn)}
        </span>

        {/* Price on image */}
        <div className="absolute bottom-1.5 left-1.5 z-10">
          <p className="font-bold text-white text-sm drop-shadow-md">
            {formatPrice(priceInfo.currentPrice, property.country)}
            {isRental && <span className="text-[10px] font-normal opacity-80">/{property.rentPeriod === 'weekly' ? t('common:wk', 'wk') : property.rentPeriod === 'daily' ? t('common:day', 'day') : t('common:mo', 'mo')}</span>}
          </p>
        </div>
      </div>

      {/* Content section - compact */}
      <div className="p-2">
        {/* Title */}
        <h3 className="font-bold text-xs text-neutral-900 line-clamp-1 mb-0.5">
          {property.title || property.address}
        </h3>

        {/* Location */}
        <p className="text-[10px] text-neutral-500 mb-1.5 line-clamp-1">
          {formatCityPlace(property.city, property.country).full}
        </p>

        {/* Specs row with icons - compact */}
        {property.propertyType === 'land' ? (
          <div className="flex items-center gap-1 text-[10px] text-neutral-600 mb-2">
            <SoftIcon name="area" className="w-4 h-4" />
            <span className="font-semibold">{area ? area.value.toLocaleString() : '—'}</span>
            <span>m²</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[10px] text-neutral-600 mb-2">
            {typeHasAttribute(property.propertyType, 'beds') && (
              <div className="flex items-center gap-0.5">
                <SoftIcon name="bed" className="w-4 h-4" />
                <span className="font-semibold">{property.beds ?? 0}</span>
              </div>
            )}
            {typeHasAttribute(property.propertyType, 'baths') && (
              <div className="flex items-center gap-0.5">
                <SoftIcon name="bath" className="w-4 h-4" />
                <span className="font-semibold">{property.baths ?? 0}</span>
              </div>
            )}
            <div className="flex items-center gap-0.5">
              <SoftIcon name="area" className="w-4 h-4" />
              <span className="font-semibold">{area ? area.value.toLocaleString() : '—'}</span>
            </div>
          </div>
        )}

        {/* CTA Button - touch-friendly */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPopupClick(property.id);
          }}
          className="w-full py-1.5 rounded-lg bg-primary hover:bg-primary-dark active:bg-primary-dark text-white text-[10px] font-semibold transition-colors flex items-center justify-center gap-1 touch-manipulation"
        >
          <span>{t('map.popup.viewDetails')}</span>
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </button>
      </div>
    </div>
  );
};
