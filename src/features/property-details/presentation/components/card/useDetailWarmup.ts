import { useCallback, useMemo } from 'react';
import type { Property } from '@/src/shared/types';
import { getGallerySources, warmImage, warmGallery } from '@/src/infrastructure/media/galleryImages';
import { detailImageUrls } from '../../../domain/cardPrice';

/**
 * Warm the detail page's gallery from the card, so a listing never opened still paints a
 * real photo at once rather than a blur. The detail gallery renders far larger than the
 * card, so these are different bytes. Hovering warms one hero per card; a press, which
 * comes before navigation, warms the whole set. Warming every photo of every hovered card
 * would mean hundreds of full-size downloads just to scan a results page.
 */
export function useDetailWarmup(imageUrl: Property['imageUrl'], images: Property['images']) {
  const urls = useMemo(() => detailImageUrls({ imageUrl, images }), [imageUrl, images]);
  const warmHero = useCallback(() => warmImage(getGallerySources(urls[0]), 'low'), [urls]);
  const warmAll = useCallback(() => warmGallery(urls, { activeIndex: 0 }), [urls]);
  return { warmHero, warmAll };
}
