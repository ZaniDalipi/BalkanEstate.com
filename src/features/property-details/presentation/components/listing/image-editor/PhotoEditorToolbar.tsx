import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUturnLeftIcon, XMarkIcon, ArrowDownTrayIcon } from '@/src/shared/icons';
import { EDITOR_COLOR_PRESETS } from '../../../../domain/photoEditor';

interface Props {
  onClose: () => void;
  color: string;
  setColor: (color: string) => void;
  lineWidth: number;
  setLineWidth: (width: number) => void;
  canUndo: boolean;
  onUndo: () => void;
  onDownload: () => void;
  isSending: boolean;
  onSend: () => void;
}

/** Close; the pen (swatches on a phone, a colour picker from `sm`), its width and undo; download and send. */
export const PhotoEditorToolbar: React.FC<Props> = ({ onClose, color, setColor, lineWidth, setLineWidth, canUndo, onUndo, onDownload, isSending, onSend }) => {
  const { t } = useTranslation(['modals']);
  return (
    <div
      className="bg-gray-900 px-2 pb-2 sm:px-4 sm:pb-3 flex items-center justify-between gap-2 sm:gap-4 flex-shrink-0"
      style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.5rem)' }}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="p-2 text-white hover:bg-gray-800 rounded-lg transition-colors"
      >
        <XMarkIcon className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>

      {/* Drawing tools - compact on mobile */}
      <div className="flex items-center gap-1 sm:gap-3 flex-1 justify-center">
        {/* Color presets for mobile */}
        <div className="flex gap-1 sm:hidden">
          {EDITOR_COLOR_PRESETS.slice(0, 4).map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-6 h-6 rounded-full border-2 ${color === c ? 'border-white' : 'border-transparent'}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        {/* Color picker for desktop */}
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="hidden sm:block w-8 h-8 rounded cursor-pointer bg-transparent"
        />

        {/* Line width - hidden on very small screens */}
        <input
          type="range"
          min="2"
          max="15"
          value={lineWidth}
          onChange={(e) => setLineWidth(Number(e.target.value))}
          className="w-16 sm:w-24 accent-primary"
        />

        {/* Undo */}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 disabled:opacity-40 transition-colors"
        >
          <ArrowUturnLeftIcon className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      {/* Action buttons */}
      <div className="flex gap-1 sm:gap-2">
        <button
          onClick={onDownload}
          className="p-2 sm:px-3 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1"
        >
          <ArrowDownTrayIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="hidden sm:inline text-sm">{t('imageEditor.download')}</span>
        </button>

        <button
          onClick={onSend}
          disabled={isSending}
          className={`p-2 sm:px-3 sm:py-2 text-white rounded-lg flex items-center gap-1 transition-colors ${
            isSending ? 'bg-green-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'
          }`}
        >
          {isSending ? (
            <svg className="animate-spin w-4 h-4 sm:w-5 sm:h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          )}
          <span className="hidden sm:inline text-sm">
            {isSending ? t('imageEditor.sending') : t('imageEditor.sendToAgent')}
          </span>
        </button>
      </div>
    </div>
  );
};
