import React, { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { viewPictureSources } from './orbit/viewSources';
import { cn } from '@/src/shared/utils/cn';
import { DARK_SHIMMER } from './StagePlaceholder';

interface ViewPictureProps {
  url: string;
  name?: string;
  /** A styled copy laid over the real one (e.g. the dive's white model): no alt text. */
  decorative?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * The camera view's rendering, stretched over the explorer frame (regions are
 * drawn over it in the same box). Until the image has arrived the stage
 * shimmers under it; then it fades in. One the browser already has shows at
 * once. Copies use the same sources, so the browser reuses the image it
 * already has (and skip the shimmer: the real one is underneath).
 */
export const ViewPicture: React.FC<ViewPictureProps> = ({ url, name, decorative, className, style }) => {
  const { t } = useTranslation('developments');
  const { src, srcSet, sizes } = viewPictureSources(url);
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(!!decorative);

  // A cached image is complete before React sees its load event.
  useLayoutEffect(() => {
    if (decorative) return;
    setLoaded(!!ref.current?.complete && (ref.current?.naturalWidth ?? 0) > 0);
  }, [src, decorative]);

  return (
    <>
      {!loaded && <span aria-hidden="true" className={cn('pointer-events-none absolute inset-0', DARK_SHIMMER)} />}
      <img
        ref={ref}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={decorative ? '' : name || t('scene.exploreHeading', 'Explore the development')}
        aria-hidden={decorative || undefined}
        draggable={false}
        onLoad={() => setLoaded(true)}
        // A failed image hides itself so buyers see the dark stage, not a broken-image icon.
        onError={(e) => {
          e.currentTarget.style.visibility = 'hidden';
          setLoaded(true);
        }}
        className={cn('pointer-events-none absolute inset-0 h-full w-full object-fill transition-opacity duration-500 motion-reduce:transition-none', className)}
        style={loaded ? style : { ...style, opacity: 0 }}
      />
    </>
  );
};
