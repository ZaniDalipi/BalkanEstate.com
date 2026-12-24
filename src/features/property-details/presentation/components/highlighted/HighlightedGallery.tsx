import React from 'react';
import PropertyImage from '@/src/shared/components/ui/PropertyImage';
import type { useAutoplayCarousel } from './useAutoplayCarousel';

// Chevron Icons
const ChevronLeftIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

const ChevronRightIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
  </svg>
);

interface Props {
  images: string[];
  totalImageCount: number;
  altBase: string;
  widths: number[];
  sizes: string;
  isHovered: boolean;
  carousel: ReturnType<typeof useAutoplayCarousel>;
  /** The badges and heart drawn over the photo. */
  children: React.ReactNode;
}

/** The card's photo: the slides, arrows (desktop), dots with the count, and its overlays. */
const HighlightedGallery: React.FC<Props> = ({ images: displayImages, totalImageCount, altBase, widths, sizes, isHovered, carousel, children }) => {
  const { current: currentImageIndex, mounted: mountedSlides } = carousel;
  return (
    <div
      className="relative w-full md:w-[42%] flex-shrink-0 aspect-[4/3] md:aspect-auto overflow-hidden bg-neutral-200"
      onTouchStart={carousel.onTouchStart}
      onTouchEnd={carousel.onTouchEnd}
    >
      {displayImages.map((imgUrl, index) => !mountedSlides.has(index) ? null : (
        <div
          key={index}
          className={`absolute inset-0 transition-opacity duration-500 ${
            index === currentImageIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <PropertyImage
            src={imgUrl}
            alt={`${altBase} - Image ${index + 1}`}
            priority={index === 0}
            widths={widths}
            sizes={sizes}
            imgClassName={isHovered ? 'scale-[1.02] transition-transform duration-[8000ms] ease-[cubic-bezier(0.05,0,0.2,1)]' : 'scale-100 transition-transform duration-[8000ms]'}
          />
        </div>
      ))}

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent z-[1]" />

      {/* Navigation Arrows - desktop only */}
      {displayImages.length > 1 && (
        <>
          <button
            onClick={carousel.prev}
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-1.5 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"
          >
            <ChevronLeftIcon className="w-4 h-4 text-neutral-700" />
          </button>
          <button
            onClick={carousel.next}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-1.5 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"
          >
            <ChevronRightIcon className="w-4 h-4 text-neutral-700" />
          </button>
        </>
      )}

      {/* Image indicator — max 3 dots + count (matches PropertyCard) */}
      {displayImages.length > 1 && (
        <div className="absolute bottom-1 left-0 right-0 flex justify-center items-center z-20 pointer-events-none gap-1">
          {displayImages.slice(0, 3).map((_, index) => (
            <button
              key={index}
              className="pointer-events-auto min-w-[28px] min-h-[28px] flex items-center justify-center focus:outline-none focus-visible:ring-1 focus-visible:ring-white"
              onClick={(e) => carousel.goTo(e, index)}
              aria-label={`Image ${index + 1} of ${totalImageCount}`}
              aria-current={index === currentImageIndex ? 'true' : undefined}
            >
              <span className={`block rounded-full transition-all duration-200 ${
                index === currentImageIndex ? 'w-3 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/60'
              }`} />
            </button>
          ))}
          {totalImageCount > 3 && (
            <span className="pointer-events-none bg-black/40 backdrop-blur-sm text-white text-[10px] font-medium px-1.5 py-0.5 rounded-full">
              +{totalImageCount - 3}
            </span>
          )}
        </div>
      )}

      {children}
    </div>
  );
};

export default HighlightedGallery;
