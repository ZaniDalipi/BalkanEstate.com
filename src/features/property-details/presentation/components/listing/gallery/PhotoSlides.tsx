import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { BuildingOfficeIcon } from '@/src/shared/icons';
import { useMediaQuery } from '@/src/shared/hooks/useMediaQuery';
import { getGallerySources, shouldCoverFrame } from '@/src/infrastructure/media/galleryImages';
import { kenBurns, slideAlt, windowedSlides } from '../../../../domain/gallerySlides';
import type { GalleryNavigation } from './useGalleryNavigation';
import type { SlideLoadState } from './useSlideLoadState';

const KEN_BURNS_DURATION = 6;
const SLIDE_TRANSITION = { duration: 0.42, ease: [0.22, 0.61, 0.36, 1] as const };

/**
 * The frame's shape, the JS half of the markup's `aspect-[4/3] sm:aspect-[16/9]`:
 * a photo is judged cover or contain against the frame it is drawn in, so
 * the two must move together. Without `matchMedia` this reads the phone frame.
 */
const CONTAINER_ASPECT_MOBILE = 4 / 3;
const CONTAINER_ASPECT_DESKTOP = 16 / 9;
const WIDE_VIEWPORT_QUERY = '(min-width: 640px)';

interface Props {
  property: Property;
  nav: GalleryNavigation;
  slides: SlideLoadState;
  onOpenViewer: () => void;
}

/**
 * The photo track: a tap opens the viewer, a swipe changes photo. Every
 * windowed photo stays mounted and is placed by its offset, so changing
 * photo is a transform rather than a mount, fetch and decode. A photo that
 * fills the frame pans slowly; one inside letterbox bars stays still over a
 * blurred copy of itself.
 */
export const PhotoSlides: React.FC<Props> = ({ property, nav, slides, onOpenViewer }) => {
  const { t } = useTranslation(['property', 'rental']);
  const containerAspect = useMediaQuery(WIDE_VIEWPORT_QUERY) ? CONTAINER_ASPECT_DESKTOP : CONTAINER_ASPECT_MOBILE;
  const visibleSlides = useMemo(() => windowedSlides(nav.images, nav.currentImageIndex), [nav.images, nav.currentImageIndex]);

  return (
    <motion.button
      onClick={onOpenViewer}
      drag={nav.images.length > 1 ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.08}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        if (info.offset.x < -50) nav.next();
        else if (info.offset.x > 50) nav.prev();
      }}
      className="absolute inset-0 focus:outline-none cursor-pointer overflow-hidden"
      style={{ touchAction: 'pan-y' }}
      aria-label={t('property:gallery.viewImages', 'View property images')}
    >
      {slides.failedUrls[nav.currentImageUrl] || visibleSlides.length === 0 ? (
        <div className="w-full h-full bg-gradient-to-br from-neutral-700 to-neutral-800 flex items-center justify-center">
          <BuildingOfficeIcon className="w-20 h-20 text-neutral-500" />
        </div>
      ) : (
        visibleSlides.map(({ item, index, offset }) => {
          const isActive = offset === 0;
          const sources = getGallerySources(item.url);
          const isLoaded = !!slides.loadedUrls[item.url];
          // Filling is judged by how much of the photo the crop keeps, not by
          // whether it is wider than 16:9 (that letterboxed a plain 4:3).
          const isWide = shouldCoverFrame(slides.aspects[item.url], containerAspect);
          const pan = kenBurns(isWide, index);

          return (
            <motion.div
              key={item.url}
              className="absolute inset-0 overflow-hidden"
              initial={false}
              animate={{ x: `${offset * 100}%` }}
              transition={SLIDE_TRANSITION}
              style={{ zIndex: isActive ? 2 : 1, willChange: 'transform' }}
              aria-hidden={!isActive}
            >
              {/* scale-150: a blur samples past the element as transparent, so
                  a smaller overflow would fade the edges back to black bars. */}
              {sources.placeholder && (
                <img
                  src={sources.placeholder}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover blur-3xl scale-150 pointer-events-none select-none"
                />
              )}
              {!isLoaded && (
                <div className="gallery-shimmer absolute inset-0 pointer-events-none" aria-hidden="true" />
              )}
              <motion.div
                className="absolute inset-0 flex items-center justify-center"
                initial={pan.from}
                animate={isActive ? pan.to : pan.from}
                transition={isActive ? { duration: KEN_BURNS_DURATION, ease: 'linear' } : { duration: 0 }}
                style={{ willChange: 'transform' }}
              >
                <img
                  ref={slides.registerSlideImage}
                  data-gallery-url={item.url}
                  src={sources.src}
                  srcSet={sources.srcSet || undefined}
                  sizes={sources.srcSet ? sources.sizes : undefined}
                  alt={slideAlt(property)}
                  width={1200}
                  height={800}
                  crossOrigin={sources.crossOrigin}
                  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                  // @ts-ignore fetchpriority is a valid HTML perf hint not yet in all TS lib defs
                  fetchpriority={isActive ? 'high' : 'low'}
                  decoding="async"
                  // Never lazy: every mounted slide is one swipe away.
                  loading="eager"
                  className={`pointer-events-none select-none w-full h-full ${isWide ? 'object-cover' : 'object-contain'}`}
                  style={{
                    opacity: isLoaded ? 1 : 0,
                    transform: isLoaded ? 'scale(1)' : 'scale(1.02)',
                    transition: 'opacity 320ms ease-out, transform 320ms ease-out',
                  }}
                  draggable={false}
                  onLoad={(e) => slides.markLoaded(item.url, e.currentTarget)}
                  onError={() => slides.markFailed(item.url)}
                />
              </motion.div>
            </motion.div>
          );
        })
      )}
    </motion.button>
  );
};
