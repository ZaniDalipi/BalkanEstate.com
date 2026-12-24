import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyImage } from '@/src/shared/types/models';
import { spotFloor } from '@/shared/utils/floorplans';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { PhotoSpotSquare } from '@/src/shared/components/property/PhotoSpotMarker';

interface Props {
  photos: PropertyImage[];
  floor: number;
  activeIndex: number;
  onJump: (index: number) => void;
}

/** Photo squares on the plan — tap one to see the photo taken there. */
const PlanPhotoSpots: React.FC<Props> = ({ photos, floor, activeIndex, onJump }) => {
  const { t } = useTranslation(['property']);
  return (
    <>
      {photos.map((photo, i) => {
          const spot = photo.floorplanSpot;
          if (!spot || spotFloor(spot) !== floor) return null;
          const isActive = i === activeIndex;
          return (
              <button
                  key={photo.url}
                  type="button"
                  className="group absolute w-6 h-6 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); onJump(i); }}
                  aria-label={t('property:floorPlan.viewer.showPhoto', 'Show photo {{n}}', { n: i + 1 })}
                  aria-pressed={isActive}
                  style={{
                      left: `${spot.x}%`,
                      top: `${spot.y}%`,
                      transform: 'translate(-50%, -50%) scale(var(--pin-scale, 1))',
                      zIndex: isActive ? 9 : 5,
                  }}
              >
                  <span className="absolute left-1/2 top-1/2 pointer-events-none">
                      <PhotoSpotSquare angle={spot.angle} active={isActive} size={isActive ? 16 : 14} coneLength={72} />
                  </span>
                  {/* Hover preview of the photo */}
                  <span className="pointer-events-none absolute left-1/2 bottom-full mb-3 -translate-x-1/2 hidden group-hover:block group-focus-visible:block w-44 rounded-md overflow-hidden shadow-lg ring-2 ring-white bg-black">
                      <img
                          src={optimizeImageUrl(photo.url, { width: 360, quality: 'auto' }) || photo.url}
                          alt=""
                          loading="lazy"
                          className="block w-full h-28 object-cover"
                      />
                  </span>
              </button>
          );
      })}
    </>
  );
};

export default PlanPhotoSpots;
