import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon, ChevronRightIcon } from '@/src/shared/icons';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import type { getGallerySources } from '@/src/infrastructure/media/galleryImages';
import { ViewerMorphLayer } from '../ViewerMorphLayer';
import ViewerPhoto from './ViewerPhoto';
import type { ZoomPan } from './useZoomPan';
import type { ViewerGestures } from './useViewerGestures';
import type { AnnotationCanvas } from './useAnnotationCanvas';

interface Props {
  images: { url: string; tag: string }[];
  imageUrls: string[];
  currentIndex: number;
  currentSources: ReturnType<typeof getGallerySources>;
  imageAreaRef: React.RefObject<HTMLDivElement>;
  imageElRef: React.MutableRefObject<HTMLImageElement | null>;
  zoomPan: ZoomPan;
  gestures: ViewerGestures;
  annotation: AnnotationCanvas;
  goPrev: () => void;
  goNext: () => void;
}

/**
 * The photo area: the blurred placeholder behind, the zoomable photo, the morph between
 * photos, the drawing canvas, the previous/next arrows and the annotate hint.
 */
const ViewerStage: React.FC<Props> = ({
  images, imageUrls, currentIndex, currentSources, imageAreaRef, imageElRef, zoomPan, gestures, annotation, goPrev, goNext,
}) => {
  const { t } = useTranslation(['property']);
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  useEffect(() => { setImageError(false); setImageLoaded(false); }, [currentIndex, images]);

  const { zoom, panX, panY, resetZoom, setZoom } = zoomPan;
  const { annotateMode, canvasRef, onDrawStart, onDrawMove, onDrawEnd, strokes, isDrawingRef } = annotation;
  const isZoomed = zoom > 1;
  return (
    <div
        ref={imageAreaRef}
        className="relative flex-1 overflow-hidden"
        onTouchStart={annotateMode ? undefined : gestures.onTouchStart}
        onTouchMove={annotateMode ? undefined : gestures.onTouchMove}
        onTouchEnd={annotateMode ? undefined : gestures.onTouchEnd}
        onWheel={gestures.onWheel}
        onMouseDown={gestures.onMouseDown}
        onMouseMove={gestures.onMouseMove}
        onMouseUp={gestures.onMouseUp}
        onMouseLeave={gestures.onMouseUp}
        style={{ touchAction: isZoomed || annotateMode ? 'none' : 'pan-y' }}
    >
        {/* Blurred LQIP backdrop */}
        {!imageError && (
            <img
                // Same placeholder URL the inline gallery uses, so opening
                // fullscreen paints the blur from cache instead of fetching.
                src={currentSources.placeholder || optimizeImageUrl(images[currentIndex].url, { width: 40, quality: 'auto:eco' })}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl scale-150 opacity-60 pointer-events-none select-none"
            />
        )}

        <ViewerPhoto
            url={images[currentIndex].url}
            sources={currentSources}
            alt={t('property:imageViewer.imageAlt', 'Property image {{current}} of {{total}}', { current: currentIndex + 1, total: images.length })}
            zoom={zoom}
            panX={panX}
            panY={panY}
            annotateMode={annotateMode}
            isGesturing={gestures.isPinching() || gestures.isDragging()}
            isDragging={gestures.isDragging()}
            imageError={imageError}
            imageLoaded={imageLoaded}
            onLoaded={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            imageElRef={imageElRef}
            onDoubleClick={annotateMode ? undefined : (isZoomed ? resetZoom : () => setZoom(2))}
        />

        {/* Photo changes dissolve through the morph; zoom and annotate use the plain photo above */}
        {!imageError && (
            <ViewerMorphLayer urls={imageUrls} index={currentIndex} hidden={isZoomed || annotateMode} />
        )}

        {/* Drawing canvas — only in annotate mode, NOT inside zoom wrapper so it covers full area */}
        {annotateMode && (
            <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full"
                style={{ cursor: 'crosshair', touchAction: 'none' }}
                onMouseDown={onDrawStart}
                onMouseMove={onDrawMove}
                onMouseUp={onDrawEnd}
                onMouseLeave={onDrawEnd}
                onTouchStart={onDrawStart}
                onTouchMove={onDrawMove}
                onTouchEnd={onDrawEnd}
            />
        )}

        {/* Prev / Next — hidden when single image, zoomed, or annotating */}
        {images.length > 1 && !isZoomed && !annotateMode && (
            <>
                <button
                    type="button"
                    onClick={goPrev}
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 bg-black/50 backdrop-blur-sm p-3 rounded-full hover:bg-black/70 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                    aria-label={t('property:imageViewer.previous', 'Previous image')}
                >
                    <ChevronLeftIcon className="w-6 h-6 text-white"/>
                </button>
                <button
                    type="button"
                    onClick={goNext}
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-10 bg-black/50 backdrop-blur-sm p-3 rounded-full hover:bg-black/70 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
                    aria-label={t('property:imageViewer.next', 'Next image')}
                >
                    <ChevronRightIcon className="w-6 h-6 text-white"/>
                </button>
            </>
        )}

        {/* Annotate hint */}
        {annotateMode && strokes.length === 0 && !isDrawingRef.current && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm text-white/70 text-xs px-4 py-2 rounded-full pointer-events-none">
                {t('property:imageViewer.annotate.hint', 'Draw on the image to annotate')}
            </div>
        )}
    </div>
  );
};

export default ViewerStage;
