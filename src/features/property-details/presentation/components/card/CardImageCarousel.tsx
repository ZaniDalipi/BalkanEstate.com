import React from 'react';
import { useTranslation } from 'react-i18next';
import PropertyImage from '@/src/shared/components/ui/PropertyImage';
import { CARD_IMAGE_SIZES, CARD_IMAGE_WIDTHS } from './cardImageSizes';
import type { useCardCarousel } from './useCardCarousel';

const ARROW = 'absolute top-1/2 -translate-y-1/2 z-20 w-7 h-7 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center transition-opacity duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-white opacity-60 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100';

interface CardImageCarouselProps {
  images: string[];
  fallbackUrl: string;
  alt: string;
  priority: boolean;
  /** Sold and rented listings show grey photos and no arrows. */
  inactive: boolean;
  carousel: ReturnType<typeof useCardCarousel>;
}

/** The card's photo with its arrows and dots. Each slide remounts the image so it fades in. */
const CardImageCarousel: React.FC<CardImageCarouselProps> = ({ images, fallbackUrl, alt, priority, inactive, carousel }) => {
  const { t } = useTranslation('property');
  const { index, direction } = carousel;
  const hasMultiple = images.length > 1;
  const stop = (turn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); turn(); };

  return (
    <div
      className="property-card__media relative w-full aspect-[4/3] overflow-hidden bg-neutral-200"
      onTouchStart={carousel.onTouchStart}
      onTouchEnd={carousel.onTouchEnd}
    >
      {/* Directional slide wrapper — keyed so a new PropertyImage mounts (and fades in) on each slide */}
      <div key={index} className={`absolute inset-0 ${direction === 'right' ? 'animate-gallery-right' : 'animate-gallery-left'}`}>
        {/* The hover zoom lives on this wrapper, not on the <img>: the image
            already spends its transition-property on the load fade-in, and
            the slide wrapper above holds a transform of its own. */}
        <div className="property-card__photo absolute inset-0">
          <PropertyImage
            src={images[index] ?? fallbackUrl}
            alt={alt}
            priority={priority}
            widths={CARD_IMAGE_WIDTHS}
            sizes={CARD_IMAGE_SIZES}
            transitionDurationClass={index === 0 ? 'duration-300' : 'duration-150'}
            imgClassName={inactive ? 'grayscale' : ''}
          />
        </div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />

      {/* Navigation arrows — always visible on touch, hover-revealed on pointer */}
      {hasMultiple && !inactive && (
        <>
          <button className={`${ARROW} left-1.5`} onClick={stop(carousel.prev)} aria-label={t('property:ui.propertyCard.previousImage', 'Previous image')}>
            <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button className={`${ARROW} right-1.5`} onClick={stop(carousel.next)} aria-label={t('property:ui.propertyCard.nextImage', 'Next image')}>
            <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* Image indicator — max 3 dots + count */}
      {hasMultiple && (
        <div className="absolute bottom-1 left-0 right-0 flex justify-center items-center z-20 pointer-events-none gap-1">
          {images.slice(0, 3).map((_, i) => (
            <button
              key={i}
              className="pointer-events-auto min-w-[28px] min-h-[28px] flex items-center justify-center focus:outline-none focus-visible:ring-1 focus-visible:ring-white"
              onClick={stop(() => carousel.goTo(i))}
              aria-label={`Image ${i + 1} of ${images.length}`}
              aria-current={i === index ? 'true' : undefined}
            >
              <span className={`block rounded-full transition-all duration-200 ${i === index ? 'w-3 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/60'}`} />
            </button>
          ))}
          {images.length > 3 && (
            <span className="pointer-events-none bg-black/40 backdrop-blur-sm text-white text-[10px] font-medium px-1.5 py-0.5 rounded-full">
              +{images.length - 3}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default CardImageCarousel;
