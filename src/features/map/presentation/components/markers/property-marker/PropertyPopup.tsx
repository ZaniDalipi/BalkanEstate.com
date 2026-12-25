import React, { useMemo } from 'react';
import { resolveDisplayArea } from '@/shared/property/area';
import type { Property } from '@/src/shared/types/models';
import { getPriceReductionInfo } from '@/src/shared/utils/priceUtils';
import { POPUP_TIER_CONFIG } from './popupTiers';
import { usePopupGallery } from './usePopupGallery';
import { PromotedPopup } from './PromotedPopup';
import { StandardPopup } from './StandardPopup';

/**
 * PropertyPopup Component
 *
 * Displays property information in map popup with image carousel.
 * Enhanced version for promoted properties with 3-image gallery.
 */
export const PropertyPopup: React.FC<{
  property: Property;
  onPopupClick: (id: string) => void;
}> = ({ property, onPopupClick }) => {
  const isRental = (property.listingType || 'sale') === 'rent';

  // Resolved rather than read off `property.sqft`: a marker popup is handed
  // whatever row the map loaded, which may not have passed through an API
  // transform, and a flat quoted only in gross and net would show "0 m²".
  const area = resolveDisplayArea(property);

  const promotionTier = property.promotionTier || 'standard';
  const tierConfig = POPUP_TIER_CONFIG[promotionTier] || POPUP_TIER_CONFIG.standard;

  // Get price reduction info
  const priceInfo = useMemo(() => getPriceReductionInfo(property), [property]);
  const gallery = usePopupGallery(property);

  // Enhanced popup for promoted properties - compact design
  // Responsive: smaller on mobile
  if (gallery.isActivelyPromoted) {
    return (
      <PromotedPopup
        property={property}
        onPopupClick={onPopupClick}
        gallery={gallery}
        tierConfig={tierConfig}
        promotionTier={promotionTier}
        priceInfo={priceInfo}
        isRental={isRental}
        area={area}
      />
    );
  }

  // Standard popup - modern clean design, compact for mobile
  return (
    <StandardPopup
      property={property}
      onPopupClick={onPopupClick}
      gallery={gallery}
      priceInfo={priceInfo}
      isRental={isRental}
      area={area}
    />
  );
};
