import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** "Sent": go to the chat, or close the editor. */
export const PhotoSentDialog: React.FC<{ onGoToChat: () => void; onClose: () => void }> = ({ onGoToChat, onClose }) => {
  const { t } = useTranslation(['modals']);
  return (
    <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10 p-4">
      <div className="bg-white rounded-xl p-5 sm:p-6 max-w-sm w-full shadow-lg animate-fade-in">
        <div className="flex justify-center mb-3">
          <SoftIcon name="check" className="w-14 h-14" />
        </div>

        <h3 className="text-lg font-semibold text-gray-900 text-center mb-1">
          {t('imageEditor.sentSuccessTitle')}
        </h3>
        <p className="text-sm text-gray-600 text-center mb-5">
          {t('imageEditor.sentSuccessMessage')}
        </p>

        <div className="flex flex-col gap-2">
          <button
            onClick={onGoToChat}
            className="w-full py-2.5 bg-primary hover:bg-primary-dark text-white rounded-lg font-medium transition-all flex items-center justify-center gap-2 text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {t('imageEditor.goToChat')}
          </button>
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-all text-sm"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
