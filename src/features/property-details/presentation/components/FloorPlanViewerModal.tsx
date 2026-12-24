import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import type { FloorplanLevel, PropertyImage } from '@/src/shared/types/models';
import { spotFloor } from '@/shared/utils/floorplans';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { usePlanImage } from './floor-plan/usePlanImage';
import { usePlanView } from './floor-plan/usePlanView';
import { usePlanZoom } from './floor-plan/usePlanZoom';
import { usePlanPointer } from './floor-plan/usePlanPointer';
import { useFloorPlanNotes } from './floor-plan/useFloorPlanNotes';
import { useNotePlacement } from './floor-plan/useNotePlacement';
import { usePlanPhotos } from './floor-plan/usePlanPhotos';
import { usePlanFloor } from './floor-plan/usePlanFloor';
import { useFloorPlanKeyboard } from './floor-plan/useFloorPlanKeyboard';
import FloorPlanHeader from './floor-plan/FloorPlanHeader';
import PlanStatusOverlays from './floor-plan/PlanStatusOverlays';
import PlanCanvas from './floor-plan/PlanCanvas';
import PlanControls from './floor-plan/PlanControls';
import PlanPhotoView from './floor-plan/PlanPhotoView';
import FloorPlanSidebar from './floor-plan/FloorPlanSidebar';

interface FloorPlanViewerModalProps {
    /** The listing's floor plans, in order (Floor 1, Floor 2, Attic…). */
    floors: FloorplanLevel[];
    propertyId?: string;
    onClose: () => void;
    /**
     * The listing's photos. When any carry a floorplanSpot, the viewer shows
     * a camera for each on the plan and a photo panel kept in sync with it:
     * picking a camera shows its photo, stepping through photos lights up
     * (and pans to) their camera.
     */
    photos?: PropertyImage[];
    /** Photo to open on (by URL), e.g. the one showing in the gallery. */
    initialPhotoUrl?: string;
    /** Called with the photo URL whenever the shown photo changes. */
    onPhotoChange?: (url: string) => void;
    /** Tab to open on. 'photos' needs photos; falls back to 'plan'. */
    initialTab?: 'photos' | 'plan';
    /** Header title, e.g. the listing's address. */
    title?: string;
    /** Short facts for the sidebar, one line each (price, rooms, size…). */
    summary?: string[];
}

/**
 * The full-screen floor plan viewer: the plan (pan, zoom, room labels kept on this
 * device), the listing's photos tied to their spots on it, and a sidebar.
 */
const FloorPlanViewerModal: React.FC<FloorPlanViewerModalProps> = ({ floors, propertyId, onClose, photos, initialPhotoUrl, onPhotoChange, initialTab = 'plan', title, summary }) => {
    const { t } = useTranslation(['property']);
    const containerRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const [annotating, setAnnotating] = useState(false);
    const [showSpots, setShowSpots] = useState(true);

    const image = usePlanImage();
    const notes = useFloorPlanNotes(propertyId);
    const planPhotos = usePlanPhotos({ photos, initialPhotoUrl, initialTab, onPhotoChange, containerRef });
    const { reload } = image;
    const { closeAll } = notes;
    const onFloorChange = useCallback(() => { reload(); closeAll(); }, [reload, closeAll]);
    const { floor, selectFloor, floorLabel, imageUrl } = usePlanFloor(floors, planPhotos.currentPhoto, onFloorChange);

    const view = usePlanView({ containerRef, contentRef, imageDimensions: image.imageDimensions, isLoading: image.isLoading });
    const { zoom, toggleZoomAt, revealSpot } = usePlanZoom({ containerRef, view, imageDimensions: image.imageDimensions });
    const pointer = usePlanPointer({ containerRef, view, annotating, toggleZoomAt, onPress: notes.closeDetail });
    const { add } = notes;
    const placeNote = useCallback((at: { x: number; y: number }) => add(at, floor), [add, floor]);
    const placement = useNotePlacement({ containerRef, view, imageDimensions: image.imageDimensions, annotating, onPlace: placeNote });
    const exitAnnotate = useCallback(() => setAnnotating(false), []);
    useFloorPlanKeyboard({
        hasPhotos: planPhotos.hasPhotos, showPhoto: planPhotos.showPhoto, activePhoto: planPhotos.activePhoto,
        detail: notes.detail, closeDetail: notes.closeDetail, editing: notes.editing, submitLabel: notes.submitLabel,
        annotating, exitAnnotate, zoom, resetTransform: view.resetTransform, onClose,
    });

    // On the plan, keep the current photo's square in view.
    const { tab, currentPhoto, allPhotos } = planPhotos;
    useEffect(() => {
        const spot = currentPhoto?.floorplanSpot;
        if (tab === 'plan' && spot && spotFloor(spot) === floor) revealSpot(spot);
    }, [tab, currentPhoto, revealSpot, floor]);

    const backdropUrl = currentPhoto?.url || allPhotos[0]?.url;

    // Portalled to <body>: opened from inside the listing form, an ancestor's
    // backdrop-filter/transform would otherwise become the containing block
    // for `fixed`, stretching the viewer to the form's height.
    return createPortal(
        <div
            className="fixed inset-0 h-[100dvh] overflow-hidden overscroll-none bg-[#1f2227] text-white z-[6000] flex flex-col"
            style={{
                paddingTop: 'env(safe-area-inset-top)',
                paddingBottom: 'env(safe-area-inset-bottom)',
                paddingLeft: 'env(safe-area-inset-left)',
                paddingRight: 'env(safe-area-inset-right)',
            }}
            role="dialog"
            aria-modal="true"
            aria-label={t('property:floorPlan.viewer.ariaLabel', 'Floor plan viewer')}
        >
            <FloorPlanHeader title={title} hasPhotos={planPhotos.hasPhotos} tab={tab} setTab={planPhotos.setTab} onClose={onClose} />

            <div className="flex-1 min-h-0 flex flex-col md:flex-row">
                {/* Stage. The plan stays mounted under the photo view so it
                    keeps its size, zoom and listeners across tab changes. */}
                <main className="relative flex-1 min-h-0 min-w-0 overflow-hidden bg-neutral-800">
                    {/* Floor Plan tab: the plan over a blurred photo of the home */}
                    {backdropUrl && (
                        <div
                            className="absolute inset-0 scale-110 bg-cover bg-center blur-xl opacity-70"
                            style={{ backgroundImage: `url("${optimizeImageUrl(backdropUrl, { width: 40, quality: 'auto:eco' }) || backdropUrl}")` }}
                            aria-hidden="true"
                        />
                    )}
                    <div className="absolute inset-0 bg-black/35" aria-hidden="true" />

                    <PlanStatusOverlays annotating={annotating} isLoading={image.isLoading} hasError={image.hasError} onRetry={image.reload} onClose={onClose} />
                    <PlanCanvas
                        containerRef={containerRef}
                        contentRef={contentRef}
                        annotating={annotating}
                        pointer={pointer}
                        placement={placement}
                        image={image}
                        imageUrl={imageUrl}
                        baseScale={view.baseScale}
                        viewScale={view.viewScale}
                        showSpots={showSpots}
                        photos={allPhotos}
                        floor={floor}
                        activePhoto={planPhotos.activePhoto}
                        onJumpToPhoto={planPhotos.jumpToPhoto}
                        notes={notes}
                    />
                    <PlanControls
                        zoom={zoom}
                        resetTransform={view.resetTransform}
                        annotating={annotating}
                        toggleAnnotate={() => setAnnotating(a => !a)}
                        floors={floors}
                        floor={floor}
                        selectFloor={selectFloor}
                        floorLabel={floorLabel}
                        spottedCount={planPhotos.spottedCount}
                        showSpots={showSpots}
                        setShowSpots={setShowSpots}
                    />
                    {tab === 'photos' && currentPhoto && <PlanPhotoView currentPhoto={currentPhoto} photos={planPhotos} />}
                </main>

                <FloorPlanSidebar
                    summary={summary}
                    floors={floors}
                    floor={floor}
                    selectFloor={selectFloor}
                    floorLabel={floorLabel}
                    photos={planPhotos}
                    notes={notes}
                />
            </div>
        </div>,
        document.body
    );
};

export default FloorPlanViewerModal;
