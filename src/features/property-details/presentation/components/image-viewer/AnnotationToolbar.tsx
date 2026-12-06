import React from 'react';
import { useTranslation } from 'react-i18next';
import { COLORS, WIDTHS } from './annotation';

interface Props {
  drawColor: string;
  setDrawColor: (color: string) => void;
  drawWidth: number;
  setDrawWidth: (width: number) => void;
  strokeCount: number;
  undo: () => void;
  clearAnnotations: () => void;
  downloadAnnotated: () => void;
  /** Shown only for a listing (there is a conversation to send to). */
  canSend: boolean;
  isSendingToChat: boolean;
  sendAnnotatedToChat: () => void;
}

/** The annotate toolbar: colours, brush sizes, undo, clear, save and send. */
const AnnotationToolbar: React.FC<Props> = ({
  drawColor, setDrawColor, drawWidth, setDrawWidth, strokeCount, undo, clearAnnotations,
  downloadAnnotated, canSend, isSendingToChat, sendAnnotatedToChat,
}) => {
  const { t } = useTranslation(['property']);
  return (
    <div className="flex-shrink-0 flex items-center gap-2 px-3 py-2 bg-neutral-900/80 backdrop-blur-sm z-20 border-t border-white/10 flex-wrap">
        {/* Color swatches */}
        <div className="flex items-center gap-1.5">
            {COLORS.map(c => (
                <button
                    key={c}
                    type="button"
                    onClick={() => setDrawColor(c)}
                    className="rounded-full transition-transform focus:outline-none"
                    style={{
                        width: drawColor === c ? 28 : 24,
                        height: drawColor === c ? 28 : 24,
                        backgroundColor: c,
                        boxShadow: drawColor === c ? `0 0 0 3px rgba(255,255,255,0.9)` : `0 0 0 1px rgba(255,255,255,0.3)`,
                        transform: drawColor === c ? 'scale(1.15)' : 'scale(1)',
                    }}
                    aria-label={`Color ${c}`}
                    aria-pressed={drawColor === c}
                />
            ))}
        </div>

        <div className="w-px h-6 bg-white/20 flex-shrink-0"/>

        {/* Brush sizes */}
        <div className="flex items-center gap-1">
            {WIDTHS.map(w => (
                <button
                    key={w}
                    type="button"
                    onClick={() => setDrawWidth(w)}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${drawWidth === w ? 'bg-white/25' : 'hover:bg-white/10'}`}
                    aria-label={`Brush size ${w}`}
                    aria-pressed={drawWidth === w}
                >
                    <div className="rounded-full bg-white" style={{ width: Math.min(w * 1.8, 18), height: Math.min(w * 1.8, 18) }}/>
                </button>
            ))}
        </div>

        <div className="w-px h-6 bg-white/20 flex-shrink-0"/>

        {/* Undo */}
        <button
            type="button"
            onClick={undo}
            disabled={strokeCount === 0}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            aria-label={t('property:ui.imageViewerModal.undoLastStroke', 'Undo last stroke')}
        >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3"/>
            </svg>
        </button>

        {/* Clear */}
        <button
            type="button"
            onClick={clearAnnotations}
            disabled={strokeCount === 0}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            aria-label={t('property:ui.imageViewerModal.clearAllAnnotations', 'Clear all annotations')}
        >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
        </button>

        {/* Download + Send to Chat */}
        <div className="ml-auto flex items-center gap-2">
            <button
                type="button"
                onClick={downloadAnnotated}
                disabled={strokeCount === 0}
                className="flex items-center gap-1.5 px-3 h-9 rounded-full text-xs font-semibold text-white bg-white/20 hover:bg-white/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                aria-label={t('property:ui.imageViewerModal.downloadAnnotatedImage', 'Download annotated image')}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                </svg>
                {t('property:imageViewer.annotate.save', 'Save')}
            </button>
            {canSend && (
                <button
                    type="button"
                    onClick={sendAnnotatedToChat}
                    disabled={strokeCount === 0 || isSendingToChat}
                    className="flex items-center gap-1.5 px-3 h-9 rounded-full text-xs font-semibold text-white bg-primary hover:bg-primary/80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label={t('property:ui.imageViewerModal.sendAnnotatedImageToChat', 'Send annotated image to chat')}
                >
                    {isSendingToChat ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                    ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"/>
                        </svg>
                    )}
                    {t('property:imageViewer.annotate.sendToChat', 'Send')}
                </button>
            )}
        </div>
    </div>
  );
};

export default AnnotationToolbar;
