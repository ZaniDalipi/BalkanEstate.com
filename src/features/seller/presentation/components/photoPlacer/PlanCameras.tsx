import React from 'react';
import { useTranslation } from 'react-i18next';
import { spotFloor } from '@/shared/utils/floorplans';
import PhotoSpotMarker, { PHOTO_SPOT_SIZE } from '@/src/shared/components/property/PhotoSpotMarker';
import { handleOffset, type Spots } from '@/src/features/seller/domain/photoPlacer';
import type { FloorplanSpot } from '@/src/shared/types/models';
import type { PlanPointer } from '../../hooks/photoPlacer/usePlanPointer';
import { PLACER_NS } from './placerStyles';

interface PlanCamerasProps {
    photos: { url: string }[];
    spots: Spots;
    floor: number;
    selected: number;
    selectedSpot: FloorplanSpot | undefined;
    pointer: PlanPointer;
}

/** The cameras on this floor (each a move target) and the aim handle of the selected one. */
const PlanCameras: React.FC<PlanCamerasProps> = ({ photos, spots, floor, selected, selectedSpot, pointer }) => {
    const { t } = useTranslation(PLACER_NS);
    const handle = selectedSpot ? handleOffset(selectedSpot.angle) : null;
    return (
        <>
            {spots.map((spot, i) => spot && spotFloor(spot) === floor && (
                <div
                    key={photos[i].url}
                    className="absolute"
                    style={{ left: `${spot.x}%`, top: `${spot.y}%`, zIndex: i === selected ? 10 : 5 }}
                >
                    <span
                        className="absolute pointer-events-none"
                        style={{
                            width: PHOTO_SPOT_SIZE,
                            height: PHOTO_SPOT_SIZE,
                            left: -PHOTO_SPOT_SIZE / 2,
                            top: -PHOTO_SPOT_SIZE / 2,
                        }}
                    >
                        <PhotoSpotMarker angle={spot.angle} active={i === selected} label={i + 1} />
                    </span>
                    {/* Drag target: the camera dot */}
                    <button
                        type="button"
                        className="absolute w-8 h-8 -left-4 -top-4 rounded-full cursor-move focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                        style={{ touchAction: 'none' }}
                        onPointerDown={(e) => pointer.startMove(e, i)}
                        aria-label={t('seller:createListing.photoSpots.moveCamera', 'Move camera for photo {{n}}', { n: i + 1 })}
                    />
                </div>
            ))}

            {/* Aim handle for the selected camera */}
            {selectedSpot && handle && (
                <button
                    type="button"
                    className="absolute w-6 h-6 -ml-3 -mt-3 rounded-full bg-white border-2 border-blue-600 shadow-md cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                    style={{
                        left: `calc(${selectedSpot.x}% + ${handle.dx}px)`,
                        top: `calc(${selectedSpot.y}% + ${handle.dy}px)`,
                        zIndex: 11,
                        touchAction: 'none',
                    }}
                    onPointerDown={(e) => pointer.startAim(e, selected)}
                    aria-label={t('seller:createListing.photoSpots.turnCamera', 'Turn camera')}
                />
            )}
        </>
    );
};

export default PlanCameras;
