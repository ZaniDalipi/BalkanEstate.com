import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { getGallerySources } from '@/src/infrastructure/media/galleryImages';

interface Props {
  url: string;
  sources: ReturnType<typeof getGallerySources>;
  alt: string;
  zoom: number;
  panX: number;
  panY: number;
  annotateMode: boolean;
  /** No transform transition while a pinch or drag is under way. */
  isGesturing: boolean;
  isDragging: boolean;
  imageError: boolean;
  imageLoaded: boolean;
  onLoaded: () => void;
  onError: () => void;
  imageElRef: React.MutableRefObject<HTMLImageElement | null>;
  onDoubleClick: (() => void) | undefined;
}

/** The photo inside its zoom and pan wrapper, or the "could not be loaded" message. */
const ViewerPhoto: React.FC<Props> = ({
  url, sources: currentSources, alt, zoom, panX, panY, annotateMode, isGesturing, isDragging,
  imageError, imageLoaded, onLoaded, onError, imageElRef, onDoubleClick,
}) => {
  const { t } = useTranslation(['property']);
  const isZoomed = zoom > 1;
  return (
    <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
            transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isGesturing ? 'none' : 'transform 0.15s ease-out',
            willChange: 'transform',
            cursor: annotateMode ? 'crosshair' : isZoomed ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
        }}
        onDoubleClick={onDoubleClick}
    >
        {imageError ? (
            <div className="flex flex-col items-center justify-center text-white p-8">
                <SoftIcon name="photo" className="w-20 h-20 opacity-70" />
                <p className="mt-4 text-sm font-medium text-white/70">{t('property:imageViewer.loadError', 'Image could not be loaded')}</p>
            </div>
        ) : (
            <img
                ref={(el) => {
                    imageElRef.current = el;
                    // A warmed photo can already be complete before
                    // onLoad is wired up; without this it would sit
                    // invisible behind the blur until the next paint.
                    if (el?.complete && el.naturalWidth > 0) onLoaded();
                }}
                key={url}
                src={currentSources.src}
                srcSet={currentSources.srcSet || undefined}
                sizes={currentSources.srcSet ? currentSources.sizes : undefined}
                crossOrigin={currentSources.crossOrigin}
                alt={alt}
                width={1920}
                height={1280}
                loading="eager"
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-ignore fetchpriority is a valid HTML perf hint not yet in all TS lib defs
                fetchpriority="high"
                decoding="async"
                draggable={false}
                className="max-w-full max-h-full object-contain select-none"
                style={{
                    userSelect: 'none',
                    pointerEvents: 'none',
                    opacity: imageLoaded ? 1 : 0,
                    transform: imageLoaded ? 'scale(1)' : 'scale(1.02)',
                    transition: 'opacity 320ms ease-out, transform 320ms ease-out',
                }}
                onLoad={onLoaded}
                onError={onError}
            />
        )}
    </div>
  );
};

export default ViewerPhoto;
