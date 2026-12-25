import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PopupTier } from './popupTiers';
import type { PopupGallery } from './usePopupGallery';

/** The promoted popup's photos, with the tier badge, arrows and dots. */
export const PromotedPhotoCarousel: React.FC<{
  property: Property;
  gallery: PopupGallery;
  tierConfig: PopupTier;
  promotionTier: string;
}> = ({ property, gallery, tierConfig, promotionTier }) => {
  const { t } = useTranslation(['property', 'common']);
  const { images, currentImageIndex, setCurrentImageIndex, imageErrors, handleImageError, nextImage, prevImage } = gallery;
  return (
    <div className="relative w-full" style={{ height: '112px' }}>
      <div className="absolute inset-0 overflow-hidden">
        {images.map((imgUrl, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-500 ${
                  index === currentImageIndex ? 'opacity-100' : 'opacity-0'
                }`}
          >
            {imageErrors.has(index) ? (
              <div className="w-full h-full bg-gradient-to-br from-neutral-100 via-neutral-200 to-neutral-300 flex items-center justify-center">
                <SoftIcon name="building" className="w-12 h-12 opacity-70" />
              </div>
            ) : (
              <img
                src={imgUrl}
                alt={`${property.title || property.address} - ${index + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={() => handleImageError(index)}
              />
            )}
          </div>
        ))}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
      </div>

      {/* Promotion tier badge - smaller */}
      <div className={`absolute top-1.5 left-1.5 ${tierConfig.bg} text-white text-[9px] font-bold px-2 py-0.5 rounded-md shadow-lg flex items-center gap-1 z-10`}>
        <SoftIcon name={tierConfig.icon} className="w-3.5 h-3.5" />
        {t(`map.popup.tierLabels.${promotionTier}`)}
      </div>

      {/* Image navigation - smaller */}
      {images.length > 1 && (
        <>
          <button
            onClick={prevImage}
            className="absolute left-1 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-neutral-700 rounded-full w-5 h-5 flex items-center justify-center transition-colors shadow text-xs z-10"
          >
            ‹
          </button>
          <button
            onClick={nextImage}
            className="absolute right-1 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-neutral-700 rounded-full w-5 h-5 flex items-center justify-center transition-colors shadow text-xs z-10"
          >
            ›
          </button>

          {/* Image dots indicator */}
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex gap-1 z-10">
            {images.map((_, index) => (
              <button
                key={index}
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentImageIndex(index);
                }}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                      index === currentImageIndex
                        ? 'bg-white w-3'
                        : 'bg-white/50 hover:bg-white/80'
                    }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
