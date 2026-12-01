import React, { Suspense, lazy } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import type { PublicUnit } from '../../../../types';
import { planViewerPhotos, type UnitPhoto } from './unitGallery';
import type { UnitViewer } from './useUnitViewer';

const ImageViewerModal = lazy(() => import('@/src/features/property-details/components/ImageViewerModal'));
const FloorPlanViewerModal = lazy(() => import('@/src/features/property-details/components/FloorPlanViewerModal'));

interface UnitMediaViewerProps {
  viewer: UnitViewer | null;
  unit: PublicUnit;
  photos: UnitPhoto[];
  onClose: () => void;
}

/**
 * The platform's own ImageViewerModal / FloorPlanViewerModal for the
 * apartment, portalled so the drawer's transform can't trap their fixed
 * positioning.
 */
export const UnitMediaViewer: React.FC<UnitMediaViewerProps> = ({ viewer, unit, photos, onClose }) => {
  const { t } = useTranslation('developments');
  if (!viewer) return null;
  const plan = unit.floorplan?.url;
  return createPortal(
    <Suspense fallback={null}>
      {viewer.kind === 'plan' && plan ? (
        <FloorPlanViewerModal floors={[{ url: plan, label: t('explorer.drawer.floorplan', 'Floor plan') }]} photos={planViewerPhotos(photos)} onClose={onClose} title={`${t('explorer.apt', 'Apt')} ${unit.unitNumber}`} />
      ) : (
        <ImageViewerModal images={photos.map((p) => ({ url: p.url, tag: 'other' }))} startIndex={viewer.kind === 'photos' ? viewer.index : 0} onClose={onClose} propertyId={unit.primaryListingId} />
      )}
    </Suspense>,
    document.body
  );
};
