import React from 'react';
import type { Property } from '@/src/shared/types';
import { ImageEditorModal } from '@/src/features/property-details/presentation/components/listing';
import { PromotionModal } from '@/src/features/promotions';
import ImageViewerModal from '../../components/ImageViewerModal';
import FloorPlanViewerModal from '../../components/FloorPlanViewerModal';
import type { PropertyGalleryState } from './usePropertyGallery';
import type { FloorPlanState } from './useFloorPlan';

interface PropertyPageModalsProps {
  property: Property;
  gallery: PropertyGalleryState;
  floorPlan: FloorPlanState;
  isEditorOpen: boolean;
  onCloseEditor: () => void;
  isPromotionOpen: boolean;
  onClosePromotion: () => void;
}

/** The photo editor, the full-screen photo viewer, the floor plan viewer and the promotion dialog. */
const PropertyPageModals: React.FC<PropertyPageModalsProps> = ({ property, gallery, floorPlan, isEditorOpen, onCloseEditor, isPromotionOpen, onClosePromotion }) => (
  <>
    {isEditorOpen && <ImageEditorModal imageUrl={gallery.currentImageUrl} property={property} onClose={onCloseEditor} />}
    {gallery.viewer && (
      <ImageViewerModal
        images={gallery.viewer.images}
        startIndex={gallery.viewer.start}
        onClose={gallery.closeViewer}
        onIndexChange={gallery.onViewerIndexChange}
        propertyId={property.id}
      />
    )}
    {floorPlan.isOpen && floorPlan.hasPlan && (
      <FloorPlanViewerModal
        floors={floorPlan.floors}
        photos={floorPlan.photos}
        initialPhotoUrl={floorPlan.photoUrl}
        initialTab={floorPlan.tab}
        title={[property.address, property.city].filter(Boolean).join(', ')}
        summary={floorPlan.summary}
        onPhotoChange={gallery.showPhoto}
        propertyId={property.id}
        onClose={floorPlan.close}
      />
    )}
    {isPromotionOpen && (
      <PromotionModal
        isOpen={isPromotionOpen}
        onClose={onClosePromotion}
        propertyId={property.id}
        propertyTitle={property.title || property.address}
        isExtension={property.isPromoted}
        currentTier={property.promotionTier as 'featured' | 'highlight' | 'premium' | undefined}
      />
    )}
  </>
);

export default PropertyPageModals;
