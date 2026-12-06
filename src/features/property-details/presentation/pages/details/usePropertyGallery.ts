import { useCallback, useMemo, useState } from 'react';
import type { Property, PropertyImageTag } from '@/src/shared/types';
import { buildGalleryImages, groupGalleryImagesByTag } from '@/shared/property/galleryImages';
import { usePhotoViewerUrl } from '../../hooks/usePhotoViewerUrl';
import { resolveViewerImages } from '../../../domain/photoParam';

/**
 * The gallery's state: the photo category and photo shown, and the full-screen viewer,
 * whose open photo lives in the URL (`?photo=N`) so every photo has its own link and Back
 * closes it. The viewer and the gallery follow each other.
 */
export function usePropertyGallery(property: Property) {
  const [activeCategory, setActiveCategory] = useState<PropertyImageTag | 'all'>('all');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const allImages = useMemo(() => buildGalleryImages(property.imageUrl, property.images), [property.imageUrl, property.images]);
  const categorized = useMemo(() => groupGalleryImagesByTag(allImages), [allImages]);
  const imagesForCategory = useMemo(
    () => (activeCategory === 'all' ? allImages : categorized[activeCategory] || []),
    [activeCategory, allImages, categorized],
  );
  const currentImageUrl = imagesForCategory[currentImageIndex]?.url || property.imageUrl;

  const photoViewer = usePhotoViewerUrl(allImages.length);
  const viewer = useMemo(
    () => (photoViewer.photoIndex === null ? null : resolveViewerImages(allImages, imagesForCategory, photoViewer.photoIndex)),
    // `images` is one of the two arrays passed in, so paging keeps its identity.
    [photoViewer.photoIndex, allImages, imagesForCategory],
  );

  const openViewer = useCallback(() => {
    photoViewer.open(Math.max(allImages.findIndex(img => img.url === currentImageUrl), 0));
  }, [allImages, currentImageUrl, photoViewer]);

  const onViewerIndexChange = useCallback((index: number) => {
    if (!viewer) return;
    const url = viewer.images[index]?.url;
    photoViewer.show(Math.max(allImages.findIndex(img => img.url === url), 0));
    // The gallery follows the viewer, so closing it lands on the same photo.
    if (viewer.images === imagesForCategory) setCurrentImageIndex(index);
  }, [viewer, allImages, imagesForCategory, photoViewer]);

  const selectCategory = useCallback((tag: PropertyImageTag | 'all') => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveCategory(tag);
    setCurrentImageIndex(0);
  }, []);

  /** Show a photo picked elsewhere (the floor plan): in this category if it is there, else under all. */
  const showPhoto = useCallback((url: string) => {
    const inCategory = imagesForCategory.findIndex(img => img.url === url);
    if (inCategory >= 0) {
      setCurrentImageIndex(inCategory);
      return;
    }
    const inAll = allImages.findIndex(img => img.url === url);
    if (inAll >= 0) {
      setActiveCategory('all');
      setCurrentImageIndex(inAll);
    }
  }, [imagesForCategory, allImages]);

  return {
    activeCategory, currentImageIndex, setCurrentImageIndex, selectCategory, showPhoto,
    allImages, currentImageUrl, viewer, openViewer, closeViewer: photoViewer.close, onViewerIndexChange,
  };
}

export type PropertyGalleryState = ReturnType<typeof usePropertyGallery>;
