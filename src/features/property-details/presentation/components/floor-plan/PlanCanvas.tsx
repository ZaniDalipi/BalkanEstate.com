import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyImage } from '@/src/shared/types/models';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { notesOnFloor } from '../../../domain/floorPlanNotes';
import PlanPhotoSpots from './PlanPhotoSpots';
import NotePin from './NotePin';
import type { FloorPlanNotes } from './useFloorPlanNotes';
import type { usePlanImage } from './usePlanImage';
import type { usePlanPointer } from './usePlanPointer';
import type { useNotePlacement } from './useNotePlacement';

interface Props {
  containerRef: React.RefObject<HTMLDivElement>;
  contentRef: React.RefObject<HTMLDivElement>;
  annotating: boolean;
  pointer: ReturnType<typeof usePlanPointer>;
  placement: ReturnType<typeof useNotePlacement>;
  image: ReturnType<typeof usePlanImage>;
  imageUrl: string;
  baseScale: number;
  viewScale: number;
  showSpots: boolean;
  photos: PropertyImage[];
  floor: number;
  activePhoto: number;
  onJumpToPhoto: (index: number) => void;
  notes: FloorPlanNotes;
}

/**
 * The interactive plan: the frame that takes the pointer, the layer the view transform
 * is written to, the plan image, its photo squares and the room labels.
 */
const PlanCanvas: React.FC<Props> = ({
  containerRef, contentRef, annotating, pointer, placement, image, imageUrl, baseScale, viewScale,
  showSpots, photos, floor, activePhoto, onJumpToPhoto, notes,
}) => {
  const { t } = useTranslation(['property']);
  const { isLoading, imageDimensions } = image;
  return (
    <div
        ref={containerRef}
        className={`absolute inset-0 overflow-hidden ${
            annotating ? 'cursor-crosshair' : pointer.isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onPointerDown={pointer.onPointerDown}
        onPointerMove={pointer.onPointerMove}
        onPointerUp={pointer.onPointerUp}
        onPointerCancel={pointer.onPointerUp}
        onMouseDown={placement.onMouseDown}
        onDoubleClick={pointer.onDoubleClick}
        onTouchStart={placement.onTouchStart}
        style={{ touchAction: 'none' }}
    >
        {/* transform is written directly by writeTransform */}
        <div ref={contentRef} style={{ transformOrigin: '0 0' }}>
            <div
                className="relative"
                style={{
                    width: imageDimensions.width ? imageDimensions.width * baseScale : 'auto',
                    height: imageDimensions.height ? imageDimensions.height * baseScale : 'auto',
                    boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.5), 0 10px 20px -5px rgba(0, 0, 0, 0.3)',
                    borderRadius: '4px',
                }}
            >
                <img
                    key={imageUrl}
                    src={optimizeImageUrl(imageUrl, { width: 2400, quality: 'auto' }) || imageUrl}
                    alt={t('property:floorPlan.viewer.floorPlanAlt', 'Floor Plan')}
                    className={`block select-none ${isLoading ? 'opacity-0' : 'opacity-100'}`}
                    style={{
                        imageRendering: viewScale > 2 ? 'pixelated' : 'auto',
                        maxWidth: 'none',
                        width: imageDimensions.width ? '100%' : undefined,
                        height: imageDimensions.height ? '100%' : undefined,
                        borderRadius: '4px',
                    }}
                    draggable={false}
                    onLoad={image.onLoad}
                    onError={image.onError}
                    onDragStart={(e) => e.preventDefault()}
                />

                {/* Photo squares — tap one to see the photo taken there */}
                {showSpots && <PlanPhotoSpots photos={photos} floor={floor} activeIndex={activePhoto} onJump={onJumpToPhoto} />}

                {/* Annotations layer */}
                {notesOnFloor(notes.notes, floor).map(ann => <NotePin key={ann.id} ann={ann} notes={notes} />)}
            </div>
        </div>
    </div>
  );
};

export default PlanCanvas;
