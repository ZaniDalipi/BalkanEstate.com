import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Property, PropertyImageTag } from '@/src/shared/types/models';
import { buildGalleryImages, groupGalleryImagesByTag } from '@/shared/property/galleryImages';
import { warmGallery } from '@/src/infrastructure/media/galleryImages';
import { stepIndex } from '../../../../domain/gallerySlides';

type Category = PropertyImageTag | 'all';

interface Options {
  activeCategory?: Category;
  currentImageIndex?: number;
  onCategoryChange?: (category: Category) => void;
  onImageIndexChange?: (index: number) => void;
}

/**
 * Which photos are shown and which one is on screen. Controlled when the
 * page passes the category and index (changes are reported, not kept),
 * otherwise kept here. Also warms every photo of the listing, outwards from
 * the one on screen, so a photo is a cache hit when it is shown.
 */
export function useGalleryNavigation(property: Property, options: Options) {
  const { activeCategory: controlledCategory, currentImageIndex: controlledIndex, onCategoryChange, onImageIndexChange } = options;
  const [internalCategory, setInternalCategory] = useState<Category>('all');
  const [internalIndex, setInternalIndex] = useState(0);
  const activeCategory = controlledCategory ?? internalCategory;
  const currentImageIndex = controlledIndex ?? internalIndex;

  const setActiveCategory = useCallback((category: Category) => {
    if (onCategoryChange) onCategoryChange(category);
    else setInternalCategory(category);
  }, [onCategoryChange]);
  const goTo = useCallback((index: number) => {
    if (onImageIndexChange) onImageIndexChange(index);
    else setInternalIndex(index);
  }, [onImageIndexChange]);

  const allImages = useMemo(() => buildGalleryImages(property.imageUrl, property.images), [property.imageUrl, property.images]);
  const categorizedImages = useMemo(() => groupGalleryImagesByTag(allImages), [allImages]);
  const images = useMemo(
    () => (activeCategory === 'all' ? allImages : categorizedImages[activeCategory] || []),
    [activeCategory, allImages, categorizedImages],
  );
  const currentImageUrl = images[currentImageIndex]?.url || property.imageUrl;

  useEffect(() => {
    const activeIndex = allImages.findIndex((img) => img.url === currentImageUrl);
    warmGallery(allImages.map((img) => img.url), { activeIndex: activeIndex >= 0 ? activeIndex : 0 });
  }, [allImages, currentImageUrl]);

  const selectCategory = useCallback((tag: Category) => {
    setActiveCategory(tag);
    goTo(0);
  }, [setActiveCategory, goTo]);
  const next = useCallback(() => goTo(stepIndex(currentImageIndex, images.length, 1)), [goTo, currentImageIndex, images.length]);
  const prev = useCallback(() => goTo(stepIndex(currentImageIndex, images.length, -1)), [goTo, currentImageIndex, images.length]);

  return { activeCategory, currentImageIndex, allImages, categorizedImages, images, currentImageUrl, selectCategory, goTo, next, prev };
}

export type GalleryNavigation = ReturnType<typeof useGalleryNavigation>;

/** Turns to the next photo every 5 s while `enabled`; pauses while the tab is hidden. */
export function useAutoRotate(enabled: boolean, next: () => void) {
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (!document.hidden) timer = setInterval(next, 5000);
    };
    const stop = () => {
      if (timer) { clearInterval(timer); timer = null; }
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, next]);
}
