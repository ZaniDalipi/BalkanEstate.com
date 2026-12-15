import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PhotoSpotsState } from '../../hooks/photoPlacer/usePhotoSpots';
import { usePlanFit } from '../../hooks/photoPlacer/usePlanFit';
import { usePlanPointer } from '../../hooks/photoPlacer/usePlanPointer';
import PlanCameras from './PlanCameras';
import { PLACER_NS, photoSrc } from './placerStyles';

interface PlanStageProps {
    floorplanUrl: string;
    photos: { url: string }[];
    state: PhotoSpotsState;
}

/** The plan, sized to fit its stage exactly, with the cameras drawn on it. */
const PlanStage: React.FC<PlanStageProps> = ({ floorplanUrl, photos, state }) => {
    const { t } = useTranslation(PLACER_NS);
    const { stageRef, setPlanNatural, planBox } = usePlanFit();
    const pointer = usePlanPointer(state);
    return (
        <div ref={stageRef} className="relative flex-1 min-h-0 min-w-0 flex items-center justify-center overflow-hidden bg-neutral-900">
            <img
                key={floorplanUrl}
                src={photoSrc(floorplanUrl, 2400)}
                alt=""
                className="hidden"
                onLoad={(e) => setPlanNatural({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
            />
            {planBox && (
                <div
                    ref={pointer.planRef}
                    className="relative cursor-crosshair select-none bg-white rounded-md shadow-2xl ring-1 ring-white/10"
                    style={{ width: planBox.width, height: planBox.height, touchAction: 'none' }}
                    onPointerDown={pointer.onPlanPointerDown}
                    onPointerMove={pointer.onPointerMove}
                    onPointerUp={pointer.onPointerUp}
                    onPointerCancel={pointer.onPointerUp}
                >
                    <img
                        src={photoSrc(floorplanUrl, 2400)}
                        alt={t('seller:createListing.photoSpots.planAlt', 'Floor plan')}
                        className="block w-full h-full rounded-md pointer-events-none"
                        draggable={false}
                    />
                    <PlanCameras
                        photos={photos}
                        spots={state.spots}
                        floor={state.floor}
                        selected={state.selected}
                        selectedSpot={state.selectedSpot}
                        pointer={pointer}
                    />
                </div>
            )}
        </div>
    );
};

export default PlanStage;
