import React, { useState, useCallback, memo, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Property } from '@/src/shared/types/models';
import { useIsSavedHome } from '@/src/features/saved';
import { highlightImageCount, highlightImageUrls } from '../../domain/highlightedCard';
import { openPropertyPage } from './card/openPropertyPage';
import { useSaveHomeAction } from './card/useSaveHomeAction';
import { useAutoplayCarousel } from './highlighted/useAutoplayCarousel';
import { useSlidePreload } from './highlighted/useSlidePreload';
import { tierStyles } from './highlighted/tierStyles';
import HighlightedGallery from './highlighted/HighlightedGallery';
import HighlightedBadges from './highlighted/HighlightedBadges';
import HighlightedCardBody from './highlighted/HighlightedCardBody';

interface HighlightedPropertyCardProps {
  property: Property;
  showToast?: (message: string, type: 'success' | 'error') => void;
}

// Props for the pure inner component
interface HighlightedCardInnerProps {
  property: Property;
  isFavorited: boolean;
  onCardClick: (e?: React.MouseEvent) => void;
  onFavoriteClick: (e: React.MouseEvent) => void;
}

// Responsive settings shared between the rendered <img> and the preloader so
// the browser serves preloaded slides straight from cache.
const IMAGE_WIDTHS = [400, 640, 800];
const IMAGE_SIZES = '(max-width: 768px) 100vw, 42vw';

/**
 * Pure inner component - handles ALL rendering, NO context subscription.
 * Wrapped in memo() so it only re-renders when its specific props change.
 */
const HighlightedCardInner = memo<HighlightedCardInnerProps>(({ property, isFavorited, onCardClick, onFavoriteClick }) => {
  const { t } = useTranslation(['property']);
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const promotionTier = property.promotionTier || 'featured';

  const displayImages = useMemo(() => highlightImageUrls(property), [property]);
  const totalImageCount = highlightImageCount(property, displayImages.length);
  useSlidePreload(displayImages, IMAGE_WIDTHS, IMAGE_SIZES);
  const carousel = useAutoplayCarousel(displayImages.length, cardRef, isHovered);

  const propertyTypeLabel = t(`property:types.${property.propertyType}`, { defaultValue: t('property:property') });
  const tier = tierStyles(promotionTier, t);

  return (
    <div
      ref={cardRef}
      className={`highlighted-property-card group bg-white rounded-2xl overflow-hidden shadow-md ${tier.border} ${tier.glow} transition-all duration-300 cursor-pointer flex flex-col md:flex-row w-full ${
        isHovered ? 'shadow-md scale-[1.005]' : ''
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onCardClick}
      data-pressable
    >
      <HighlightedGallery
        images={displayImages}
        totalImageCount={totalImageCount}
        altBase={property.title || propertyTypeLabel}
        widths={IMAGE_WIDTHS}
        sizes={IMAGE_SIZES}
        isHovered={isHovered}
        carousel={carousel}
      >
        <HighlightedBadges
          tier={promotionTier}
          tierBadge={tier.badge}
          tierLabel={tier.label}
          hasUrgentBadge={property.hasUrgentBadge}
          isFavorited={isFavorited}
          onFavoriteClick={onFavoriteClick}
        />
      </HighlightedGallery>
      <HighlightedCardBody property={property} propertyTypeLabel={propertyTypeLabel} onCardClick={onCardClick} />
    </div>
  );
});

HighlightedCardInner.displayName = 'HighlightedCardInner';

/**
 * Outer connected component - thin wrapper that reads the saved state and builds stable
 * handlers, and passes them to the memoized inner component.
 */
const HighlightedPropertyCard: React.FC<HighlightedPropertyCardProps> = ({ property, showToast }) => {
  const { t } = useTranslation();
  const isFavorited = useIsSavedHome(property.id);

  const handleCardClick = useCallback((e?: React.MouseEvent) => {
    e?.stopPropagation();
    openPropertyPage(property);
  }, [property]);

  const handleFavoriteClick = useSaveHomeAction(property, () =>
    showToast?.(t('property:ui.highlightedPropertyCard.failedToSavePropertyPlease', 'Failed to save property. Please try again.'), 'error'));

  return (
    <HighlightedCardInner
      property={property}
      isFavorited={isFavorited}
      onCardClick={handleCardClick}
      onFavoriteClick={handleFavoriteClick}
    />
  );
};

export default memo(HighlightedPropertyCard);
