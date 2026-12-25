import React, { useState, useEffect, useCallback } from 'react';
import type { Property } from '@/src/shared/types/models';

/** The popup's photos: up to three for a promoted home (turning every 2.5 s), all for the others; broken ones remembered. */
export function usePopupGallery(property: Property) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState<Set<number>>(new Set());

  // Check if property is actively promoted
  const isActivelyPromoted = property.isPromoted &&
    property.promotionEndDate &&
    property.promotionEndDate > Date.now();

  // For promoted properties, show up to 3 images; for regular, show all
  const images =
    property.images && property.images.length > 0
      ? property.images.slice(0, isActivelyPromoted ? 3 : property.images.length).map((img) => typeof img === 'string' ? img : img.url)
      : [property.imageUrl];

  const nextImage = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  }, [images.length]);

  const prevImage = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  const handleImageError = useCallback((index: number) => {
    setImageErrors(prev => new Set(prev).add(index));
  }, []);

  // Auto-advance for promoted properties
  useEffect(() => {
    if (!isActivelyPromoted || images.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [isActivelyPromoted, images.length]);

  return { isActivelyPromoted, images, currentImageIndex, setCurrentImageIndex, imageErrors, handleImageError, nextImage, prevImage };
}

export type PopupGallery = ReturnType<typeof usePopupGallery>;
