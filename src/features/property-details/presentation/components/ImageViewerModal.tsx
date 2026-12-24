import React, { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { getGallerySources, warmGallery, VIEWER_SIZES } from '@/src/infrastructure/media/galleryImages';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useZoomPan } from './image-viewer/useZoomPan';
import { useAnnotationCanvas } from './image-viewer/useAnnotationCanvas';
import { useSendToChat } from './image-viewer/useSendToChat';
import { useViewerNavigation } from './image-viewer/useViewerNavigation';
import { useViewerGestures } from './image-viewer/useViewerGestures';
import { useViewerKeyboard } from './image-viewer/useViewerKeyboard';
import ViewerTopBar from './image-viewer/ViewerTopBar';
import AnnotationToolbar from './image-viewer/AnnotationToolbar';
import ViewerStage from './image-viewer/ViewerStage';

import { canReimaginePhoto, type PhotoOwner } from '@/src/features/room-styler';

const RoomStylerModal = lazy(() => import('../../../room-styler/RoomStylerModal.lazy'));

interface ImageViewerModalProps {
    images: { url: string; tag: string }[];
    startIndex: number;
    onClose: () => void;
    propertyId?: string;
    /**
     * What the photos belong to, for the AI Room Styler on external photos.
     * Defaults to the listing `propertyId`.
     */
    photoOwner?: PhotoOwner;
    /** Called when the user moves to another photo (e.g. to put it in the URL). */
    onIndexChange?: (index: number) => void;
}

/** The full-screen photo viewer: zoom and pan, drawing on a photo, and the AI Room Styler. */
const ImageViewerModal: React.FC<ImageViewerModalProps> = ({ images, startIndex, onClose, propertyId, photoOwner, onIndexChange }) => {
    const { state, dispatch } = useAppContext();
    const [showStyler, setShowStyler] = useState(false);
    const imageElRef = useRef<HTMLImageElement | null>(null);
    const imageAreaRef = useRef<HTMLDivElement>(null);
    const zoomPan = useZoomPan(imageAreaRef, imageElRef);
    const annotation = useAnnotationCanvas(imageElRef);
    const { resetZoom, zoomRef } = zoomPan;
    const { reset: resetAnnotation, setAnnotateMode, annotateMode } = annotation;
    const resetView = useCallback(() => { resetZoom(); resetAnnotation(); }, [resetZoom, resetAnnotation]);
    const { currentIndex, goNext, goPrev } = useViewerNavigation(images.length, startIndex, resetView, onIndexChange);
    const chat = useSendToChat(propertyId, annotation.buildAnnotatedCanvas, onClose);
    const gestures = useViewerGestures({ zoomPan, annotateMode, goNext, goPrev, onClose });
    const exitAnnotate = useCallback(() => setAnnotateMode(false), [setAnnotateMode]);
    const isZoomedNow = useCallback(() => zoomRef.current > 1, [zoomRef]);
    useViewerKeyboard({
        annotateMode, isZoomed: isZoomedNow, exitAnnotate, goNext, goPrev, onClose, resetZoom,
        zoomIn: zoomPan.zoomIn, zoomOut: zoomPan.zoomOut, undo: annotation.undo,
    });

    // The AI Room Styler works on our own stored photos, and on external
    // photos of a known listing, development or draft (fetched on demand, never stored).
    const owner = useMemo<PhotoOwner | undefined>(
        () => photoOwner ?? (propertyId ? { kind: 'property', id: propertyId } : undefined),
        [photoOwner, propertyId],
    );
    const currentUrl = images[currentIndex]?.url;
    const canRestyle = canReimaginePhoto(currentUrl, owner);

    const openStyler = useCallback(() => {
        if (!state.isAuthenticated) {
            dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
            return;
        }
        setShowStyler(true);
    }, [state.isAuthenticated, dispatch]);

    // Zoom and drawing are per photo.
    useEffect(() => { resetView(); }, [currentIndex, images, resetView]);

    // Warm neighbours with the exact request the <img> below will make — same
    // srcSet/sizes/crossOrigin. Preloading a single hard-coded width (or without
    // crossOrigin) lands in a different cache entry and is silently re-fetched.
    useEffect(() => {
        if (images.length <= 1) return;
        warmGallery(images.map(img => img.url), { activeIndex: currentIndex, sizes: VIEWER_SIZES, fallbackWidth: 1920 });
    }, [currentIndex, images]);

    const imageUrls = useMemo(() => images.map(img => img.url), [images]);

    const currentSources = useMemo(
        () => getGallerySources(images[currentIndex]?.url, { sizes: VIEWER_SIZES, fallbackWidth: 1920 }),
        [images, currentIndex]
    );

    if (images.length === 0) return null;

    const isZoomed = zoomPan.zoom > 1;

    // Portalled to <body>: the pages that open the viewer can sit in their own
    // stacking context, which would leave the z-50 sidebar rail painted on top.
    return createPortal(
        <div className="fixed inset-0 bg-black z-[6000] flex flex-col" role="dialog" aria-modal="true">
            <ViewerTopBar
                zoom={zoomPan.zoom}
                zoomIn={zoomPan.zoomIn}
                zoomOut={zoomPan.zoomOut}
                resetZoom={resetZoom}
                canRestyle={canRestyle}
                openStyler={openStyler}
                annotateMode={annotateMode}
                onToggleAnnotate={() => { if (!annotateMode && isZoomed) resetZoom(); setAnnotateMode(m => !m); }}
                onClose={onClose}
            />

            {annotateMode && (
                <AnnotationToolbar
                    drawColor={annotation.drawColor}
                    setDrawColor={annotation.setDrawColor}
                    drawWidth={annotation.drawWidth}
                    setDrawWidth={annotation.setDrawWidth}
                    strokeCount={annotation.strokes.length}
                    undo={annotation.undo}
                    clearAnnotations={annotation.clear}
                    downloadAnnotated={annotation.download}
                    canSend={!!propertyId}
                    isSendingToChat={chat.isSending}
                    sendAnnotatedToChat={chat.send}
                />
            )}

            <ViewerStage
                images={images}
                imageUrls={imageUrls}
                currentIndex={currentIndex}
                currentSources={currentSources}
                imageAreaRef={imageAreaRef}
                imageElRef={imageElRef}
                zoomPan={zoomPan}
                gestures={gestures}
                annotation={annotation}
                goPrev={goPrev}
                goNext={goNext}
            />

            {/* ── Bottom bar ───────────────────────────────────────────────── */}
            <div
                className="flex-shrink-0 flex items-center justify-center z-20"
                style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)', height: 'calc(env(safe-area-inset-bottom, 0px) + 3rem)' }}
            >
                {images.length > 1 && (
                    <div className="bg-black/50 backdrop-blur-sm text-white text-sm font-medium px-4 py-1.5 rounded-full" role="status" aria-live="polite">
                        {currentIndex + 1} / {images.length}
                    </div>
                )}
            </div>

            {/* AI Room Styler overlay */}
            {showStyler && currentUrl && (
                <Suspense fallback={null}>
                    <RoomStylerModal imageUrl={currentUrl} owner={owner} onClose={() => setShowStyler(false)} />
                </Suspense>
            )}
        </div>,
        document.body,
    );
};

export default ImageViewerModal;
