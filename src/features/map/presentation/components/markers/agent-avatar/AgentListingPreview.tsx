import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatPrice } from '@/src/shared/utils/currency';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { formatCityPlace } from '@/shared/geo';
import type { HighlightedProperty } from '../../../context/HighlightedPropertiesContext';

/** The listing's photo (opens it), price, urgent badge, title and place. */
export const AgentListingPreview: React.FC<{ property: HighlightedProperty; onView: () => void }> = ({ property, onView }) => {
  const { t } = useTranslation(['property']);
  return (
    <>
      <div className="relative rounded-lg overflow-hidden mb-1.5 sm:mb-2 group cursor-pointer" onClick={onView}>
        <img
          src={optimizeImageUrl(property.imageUrl, { width: 384, quality: 'auto', crop: 'fill' })}
          alt={property.title || property.address}
          loading="lazy"
          decoding="async"
          width={384}
          height={256}
          className="w-full h-16 sm:h-20 md:h-24 object-cover transition-transform duration-500 "
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {/* Price badge - smaller on mobile */}
        <div className="absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 bg-white/95 backdrop-blur-sm px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md shadow-lg">
          <span className="text-xs sm:text-sm font-bold text-gray-900">
            {formatPrice(property.price, property.country)}
          </span>
        </div>

        {/* Urgent badge */}
        {property.hasUrgentBadge && (
          <div
            className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 bg-red-500 text-white text-[8px] sm:text-[10px] font-bold px-1 sm:px-1.5 py-0.5 rounded  flex items-center gap-0.5"
            style={{ boxShadow: '0 0 10px 2px rgba(239, 68, 68, 0.6), 0 0 16px 4px rgba(239, 68, 68, 0.3)' }}
          >
            <SoftIcon name="flame" className="w-4 h-4" /> <span className="hidden xs:inline">{t('property:status.urgent')}</span>
          </div>
        )}
      </div>

      {/* Property Info - more compact */}
      <div className="mb-1.5 sm:mb-2">
        <h3 className="font-bold text-gray-900 text-xs sm:text-sm mb-0.5 line-clamp-1">
          {property.title || property.address}
        </h3>
        <p className="text-gray-500 text-[10px] sm:text-xs flex items-center gap-0.5 sm:gap-1 line-clamp-1">
          <SoftIcon name="pin" className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
          <span className="truncate">{formatCityPlace(property.city, property.country).full}</span>
        </p>
      </div>
    </>
  );
};
