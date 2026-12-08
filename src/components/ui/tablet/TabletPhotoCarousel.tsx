import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl, imageSrcSet } from '@/config/mediaConfig';
import { useSwipeGesture } from '@/src/hooks/useSwipeGesture';
import { stepPhoto } from './cardPhotos';

interface TabletPhotoCarouselProps {
  photos: string[];
  alt: string;
  /** Overlays drawn over the photo (badges, price). */
  children?: React.ReactNode;
}

const ARROW = 'absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-slate-800 shadow-md transition-opacity duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-95 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/photos:opacity-100 focus-visible:opacity-100';

/**
 * The listing's photos the way an iPad shows them: swipe sideways, or use the
 * arrows, with page dots underneath. Taps on the controls stay here instead of
 * opening the listing.
 */
export const TabletPhotoCarousel: React.FC<TabletPhotoCarouselProps> = ({ photos, alt, children }) => {
  const { t } = useTranslation(['home']);
  const [index, setIndex] = useState(0);
  const count = photos.length;
  const go = useCallback((delta: number) => setIndex((i) => stepPhoto(i, delta, count)), [count]);
  const swipe = useSwipeGesture({ onSwipeLeft: () => go(1), onSwipeRight: () => go(-1), minDistance: 40 });
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const current = photos[index] ?? photos[0];

  return (
    <div className="group/photos relative h-full w-full overflow-hidden bg-slate-100" {...(count > 1 ? swipe : {})}>
      {current && (
        <img
          key={current}
          src={optimizeImageUrl(current, { width: 800 })}
          srcSet={imageSrcSet(current, [480, 800, 1200])}
          sizes="(max-width: 768px) 92vw, 360px"
          alt={alt}
          draggable={false}
          decoding="async"
          className="h-full w-full select-none object-cover animate-fade-in motion-reduce:animate-none"
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
      {children}
      {count > 1 && (
        <>
          <button type="button" onClick={(e) => { stop(e); go(-1); }} aria-label={t('home:featured.prevImage', 'Previous image')} className={`${ARROW} left-2`}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button type="button" onClick={(e) => { stop(e); go(1); }} aria-label={t('home:featured.nextImage', 'Next image')} className={`${ARROW} right-2`}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          </button>
          <div aria-hidden="true" className="absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded-full bg-black/45 px-2 py-1">
            {photos.map((url, i) => (
              <span key={url} className={`block h-1.5 rounded-full transition-all duration-200 ${i === index ? 'w-3 bg-white' : 'w-1.5 bg-white/55'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
