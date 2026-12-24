import { useEffect } from 'react';
import { getPropertyImageSources } from '@/src/shared/components/ui/PropertyImage';

/**
 * Preload every slide up front. The card auto-advances through all photos (and lets the
 * user jump via dots), and non-first layers render with loading="lazy", so warming the
 * cache here makes each switch instant instead of fading in from a placeholder. The
 * widths and sizes must be the rendered <img>'s, so the browser serves it from cache.
 */
export function useSlidePreload(urls: string[], widths: number[], sizes: string) {
  useEffect(() => {
    if (urls.length <= 1) return;
    urls.forEach((url) => {
      if (!url) return;
      const { mainSrc, srcSet } = getPropertyImageSources(url, widths);
      const img = new Image();
      // Set sizes/srcSet before src so the browser picks the same responsive
      // candidate the rendered <img> will use.
      img.sizes = sizes;
      if (srcSet) img.srcset = srcSet;
      img.src = mainSrc;
    });
  }, [urls, widths, sizes]);
}
