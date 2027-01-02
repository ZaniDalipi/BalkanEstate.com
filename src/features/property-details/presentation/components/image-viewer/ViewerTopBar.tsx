import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  zoom: number;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  canRestyle: boolean;
  openStyler: () => void;
  annotateMode: boolean;
  onToggleAnnotate: () => void;
  onClose: () => void;
}

/** The viewer's top bar: zoom pill, Reimagine, the annotate toggle and Close. */
const ViewerTopBar: React.FC<Props> = ({ zoom, zoomIn, zoomOut, resetZoom, canRestyle, openStyler, annotateMode, onToggleAnnotate, onClose }) => {
  const { t } = useTranslation(['property']);
  return (
    <div
        className="flex-shrink-0 flex items-center gap-2 px-3 z-20"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.5rem)', height: 'calc(env(safe-area-inset-top, 0px) + 3.5rem)' }}
    >
        {/* Zoom controls pill */}
        <div className="flex items-center rounded-full bg-white/10 backdrop-blur-sm overflow-hidden">
            <button
                type="button"
                onClick={zoomOut}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                aria-label={t('property:ui.imageViewerModal.zoomOut', 'Zoom out')}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                    <circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="M21 21l-4.35-4.35M8 11h6"/>
                </svg>
            </button>
            <button
                type="button"
                onClick={resetZoom}
                className="px-2 text-white text-xs font-semibold min-w-[46px] min-h-[44px] flex items-center justify-center hover:bg-white/10 transition-colors tabular-nums"
                aria-label={t('property:ui.imageViewerModal.resetZoom', 'Reset zoom')}
            >
                {Math.round(zoom * 100)}%
            </button>
            <button
                type="button"
                onClick={zoomIn}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                aria-label={t('property:ui.imageViewerModal.zoomIn', 'Zoom in')}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                    <circle cx="11" cy="11" r="8"/><path strokeLinecap="round" d="M21 21l-4.35-4.35M11 8v6M8 11h6"/>
                </svg>
            </button>
        </div>

        {/* Reimagine (AI Room Styler) */}
        {canRestyle && !annotateMode && (
            <button
                type="button"
                onClick={openStyler}
                className="flex items-center gap-1.5 px-3 min-h-[44px] rounded-full text-sm font-medium bg-white/10 text-white/80 hover:text-white hover:bg-white/20 backdrop-blur-sm transition-colors"
                aria-label={t('property:roomStyler.reimagine', 'Reimagine this room')}
            >
                <SoftIcon name="sofa" className="w-5 h-5 flex-shrink-0" />
                <span className="hidden sm:inline">{t('property:roomStyler.reimagine', 'Reimagine')}</span>
            </button>
        )}

        {/* Annotate toggle */}
        <button
            type="button"
            onClick={onToggleAnnotate}
            className={`flex items-center gap-1.5 px-3 min-h-[44px] rounded-full text-sm font-medium backdrop-blur-sm transition-colors ${
                annotateMode ? 'bg-amber-500 text-white' : 'bg-white/10 text-white/80 hover:text-white hover:bg-white/20'
            }`}
            aria-pressed={annotateMode}
            aria-label={t('property:ui.imageViewerModal.toggleAnnotationMode', 'Toggle annotation mode')}
        >
            <SoftIcon name="pencil" className="w-5 h-5 flex-shrink-0" />
            <span className="hidden sm:inline">{annotateMode ? t('property:imageViewer.annotate.done', 'Done') : t('property:imageViewer.annotate.label', 'Annotate')}</span>
        </button>

        {/* Close */}
        <button
            type="button"
            onClick={onClose}
            className="ml-auto min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white/80 hover:text-white transition-colors"
            aria-label={t('property:imageViewer.close', 'Close image viewer')}
        >
            <XMarkIcon className="w-6 h-6"/>
        </button>
    </div>
  );
};

export default ViewerTopBar;
