import React from 'react';
import { createPortal } from 'react-dom';
import type { FloorplanSpot } from '@/src/shared/types/models';
import { spotsForSave } from '@/src/features/seller/domain/photoPlacer';
import { usePhotoSpots } from '../hooks/photoPlacer/usePhotoSpots';
import { usePlacerLayer } from '../hooks/photoPlacer/usePlacerLayer';
import PlacerHeader from './photoPlacer/PlacerHeader';
import FloorTabs from './photoPlacer/FloorTabs';
import PlanStage from './photoPlacer/PlanStage';
import SelectedPhotoPanel from './photoPlacer/SelectedPhotoPanel';
import PhotoThumbList from './photoPlacer/PhotoThumbList';

interface PlacerPhoto {
    url: string;
    tag?: string;
    floorplanSpot?: FloorplanSpot;
}

interface FloorPlanPhotoPlacerProps {
    /** The listing's floor plans, in order (Floor 1, Floor 2…). */
    floors: { url: string; label: string }[];
    photos: PlacerPhoto[];
    /** Index-aligned with photos; undefined = not on the plan. */
    onSave: (spots: (FloorplanSpot | undefined)[]) => void;
    onClose: () => void;
}

/**
 * Lets a seller mark where each listing photo was taken on the floor plan and
 * which way the camera faced. Buyers then see those cameras on the plan, kept
 * in sync with the photos (FloorPlanViewerModal, PropertyGallery).
 *
 * Tap the plan to place the selected photo and drag to aim it; drag a camera
 * to move it; drag the round handle to turn it.
 */
const FloorPlanPhotoPlacer: React.FC<FloorPlanPhotoPlacerProps> = ({ floors, photos, onSave, onClose }) => {
    const state = usePhotoSpots(photos);
    const rootRef = usePlacerLayer(onClose);
    const floorplanUrl = floors[Math.min(state.floor, floors.length - 1)]?.url ?? '';

    const save = () => {
        onSave(spotsForSave(state.spots));
        onClose();
    };

    return createPortal(
        <div
            ref={rootRef}
            className="fixed inset-0 z-[6000] h-[100dvh] bg-neutral-950 text-white flex flex-col overflow-hidden overscroll-none"
            style={{
                paddingTop: 'env(safe-area-inset-top)',
                paddingBottom: 'env(safe-area-inset-bottom)',
                paddingLeft: 'env(safe-area-inset-left)',
                paddingRight: 'env(safe-area-inset-right)',
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="photo-spots-title"
        >
            <PlacerHeader placed={state.placedCount} total={photos.length} onCancel={onClose} onSave={save} />
            <FloorTabs floors={floors} spots={state.spots} floor={state.floor} onFloor={state.setFloor} />

            <div className="flex-1 min-h-0 flex flex-col md:flex-row">
                <PlanStage floorplanUrl={floorplanUrl} photos={photos} state={state} />

                {/* Photo panel: side column on desktop, bottom bar on phones */}
                <aside className="flex-shrink-0 flex flex-col min-h-0 md:w-[320px] lg:w-[360px] border-t md:border-t-0 md:border-l border-white/10 bg-neutral-950">
                    <SelectedPhotoPanel floors={floors} photoUrl={photos[state.selected]?.url ?? ''} state={state} />
                    <PhotoThumbList photos={photos} spots={state.spots} selected={state.selected} onSelect={state.selectPhoto} />
                </aside>
            </div>
        </div>,
        document.body
    );
};

export default FloorPlanPhotoPlacer;
