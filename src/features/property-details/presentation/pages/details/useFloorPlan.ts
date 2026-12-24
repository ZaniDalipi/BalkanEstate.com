import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { formatPrice } from '@/src/shared/utils/currency';
import { getFloorPlans } from '@/shared/utils/floorplans';
import type { PropertyGalleryState } from './usePropertyGallery';

/**
 * The floor plan viewer, kept in step with the gallery: opened from the gallery's mini
 * plan it starts on that photo (Photos tab); from the floor plan section, on the plan.
 * A photo picked in the viewer is shown in the gallery.
 */
export function useFloorPlan(property: Property, gallery: PropertyGalleryState) {
  const { t } = useTranslation('property');
  const [isOpen, setIsOpen] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [tab, setTab] = useState<'photos' | 'plan'>('plan');
  const floors = getFloorPlans(property);
  const { currentImageUrl, allImages } = gallery;

  const open = useCallback((fromPhoto?: string) => {
    setPhotoUrl(fromPhoto ?? currentImageUrl);
    setTab(fromPhoto ? 'photos' : 'plan');
    setIsOpen(true);
  }, [currentImageUrl]);

  // Every photo in gallery order with its spot on the plan (the main image entry in
  // allImages is synthesised, so spots are looked up by URL).
  const photos = useMemo(
    () => allImages.filter(img => img.url).map(img => ({ ...img, floorplanSpot: property.images?.find(i => i.url === img.url)?.floorplanSpot })),
    [allImages, property.images],
  );

  const summary = useMemo(() => {
    const facts = [
      property.beds ? `${property.beds} ${t('property:features.bedrooms', 'Bedrooms')}` : '',
      property.baths ? `${property.baths} ${t('property:features.bathrooms', 'Bathrooms')}` : '',
      property.sqft ? `${property.sqft} m²` : '',
    ].filter(Boolean).join(' · ');
    return [property.price ? formatPrice(property.price, property.country) : '', facts].filter(Boolean);
  }, [property.beds, property.baths, property.sqft, property.price, property.country, t]);

  return { floors, hasPlan: floors.length > 0, isOpen, open, close: () => setIsOpen(false), photoUrl, tab, photos, summary };
}

export type FloorPlanState = ReturnType<typeof useFloorPlan>;
