import React from 'react';
import type { Property } from '@/src/shared/types/models';
import type { PopupTier } from './popupTiers';
import type { PopupGallery } from './usePopupGallery';
import type { PopupPriceInfo, PopupArea } from './popupTypes';
import { PromotedPhotoCarousel } from './PromotedPhotoCarousel';
import { PromotedPopupDetails } from './PromotedPopupDetails';

/** Enhanced popup for promoted properties - compact design, smaller on mobile. */
export const PromotedPopup: React.FC<{
  property: Property;
  onPopupClick: (id: string) => void;
  gallery: PopupGallery;
  tierConfig: PopupTier;
  promotionTier: string;
  priceInfo: PopupPriceInfo;
  isRental: boolean;
  area: PopupArea;
}> = ({ property, onPopupClick, gallery, tierConfig, promotionTier, priceInfo, isRental, area }) => (
    <div
      className="cursor-pointer rounded-xl overflow-hidden border-2 bg-white"
      style={{ width: '192px', maxWidth: '192px' }}
      onClick={() => onPopupClick(property.id)}
    >
      {/* Image carousel - fixed container */}
      <PromotedPhotoCarousel property={property} gallery={gallery} tierConfig={tierConfig} promotionTier={promotionTier} />

      {/* Content section - compact */}
      <PromotedPopupDetails property={property} priceInfo={priceInfo} isRental={isRental} area={area} />
    </div>
);
