import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FloorplanSpot } from '@/src/shared/types/property.types';
import PhotoSpotMarker, { PHOTO_SPOT_SIZE } from '@/src/shared/components/property/PhotoSpotMarker';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';

interface Props { currentSpot: FloorplanSpot; currentSpotPlanUrl: string; currentImageUrl: string; onOpenFloorPlan: (photoUrl: string) => void }

/** Where this photo was taken on its floor's plan, and which way it looks; opens the plan there. */
export const FloorPlanMini: React.FC<Props> = ({ currentSpot, currentSpotPlanUrl, currentImageUrl, onOpenFloorPlan }) => {
  const { t } = useTranslation(['property', 'rental']);
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onOpenFloorPlan(currentImageUrl); }}
      className="absolute bottom-3 left-3 z-[4] rounded-lg bg-white/95 p-1 shadow-lg ring-1 ring-black/10 hover:scale-[1.03] active:scale-95 transition-transform"
      aria-label={t('property:gallery.seeOnFloorPlan', 'See where this photo was taken on the floor plan')}
      title={t('property:gallery.seeOnFloorPlan', 'See where this photo was taken on the floor plan')}
    >
      <span className="relative block overflow-hidden rounded">
        <img
          src={optimizeImageUrl(currentSpotPlanUrl, { width: 320, quality: 'auto' }) || currentSpotPlanUrl}
          alt=""
          className="block w-auto h-auto max-w-[96px] max-h-[72px] sm:max-w-[150px] sm:max-h-[110px]"
          draggable={false}
        />
        <span
          className="absolute pointer-events-none"
          style={{
            left: `${currentSpot.x}%`,
            top: `${currentSpot.y}%`,
            width: PHOTO_SPOT_SIZE,
            height: PHOTO_SPOT_SIZE,
            marginLeft: -PHOTO_SPOT_SIZE / 2,
            marginTop: -PHOTO_SPOT_SIZE / 2,
            transform: 'scale(0.5)',
            transition: 'left 0.35s ease-out, top 0.35s ease-out',
          }}
        >
          <PhotoSpotMarker angle={currentSpot.angle} active />
        </span>
      </span>
    </button>
  );
};
