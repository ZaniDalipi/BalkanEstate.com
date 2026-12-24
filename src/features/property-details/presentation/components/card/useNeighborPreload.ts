import { useEffect } from 'react';
import { getPropertyImageSources } from '@/src/shared/components/ui/PropertyImage';
import { CARD_IMAGE_SIZES, CARD_IMAGE_WIDTHS } from './cardImageSizes';

/**
 * Preload the next and previous photos so a switch is near-instant instead of a fresh
 * fetch on each arrow or swipe. The URLs are the exact ones the <img> would request (same
 * widths and sizes), so the browser serves them from its cache. Multi-photo cards only.
 */
export function useNeighborPreload(images: string[], index: number) {
  useEffect(() => {
    if (images.length <= 1) return;
    const neighbors = [(index + 1) % images.length, (index - 1 + images.length) % images.length];
    neighbors.forEach((idx) => {
      const url = images[idx];
      if (!url) return;
      const { mainSrc, srcSet } = getPropertyImageSources(url, CARD_IMAGE_WIDTHS);
      const img = new Image();
      // Set sizes/srcSet before src so the browser picks the same responsive
      // candidate the rendered <img> will use.
      img.sizes = CARD_IMAGE_SIZES;
      if (srcSet) img.srcset = srcSet;
      img.src = mainSrc;
    });
  }, [index, images]);
}
