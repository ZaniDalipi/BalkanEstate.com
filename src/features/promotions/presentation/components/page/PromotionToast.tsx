import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Toast } from '../../hooks/useMyPromotions';

const TONE = {
  success: 'bg-green-50 border-green-200 text-green-800',
  error: 'bg-red-50 border-red-200 text-red-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
};
const ICON = {
  success: { className: 'w-5 h-5 text-green-500', d: 'M5 13l4 4L19 7' },
  error: { className: 'w-5 h-5 text-red-500', d: 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  info: { className: 'w-5 h-5 text-blue-500', d: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
};

/** The outcome of an action, top right, until it times out or is closed. */
const PromotionToast: React.FC<{ toast: Toast; onClose: () => void }> = ({ toast, onClose }) => {
  const { t } = useTranslation(['common']);
  const icon = ICON[toast.type];
  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`fixed top-4 right-4 z-50 max-w-md p-4 rounded-xl shadow-lg border animate-in slide-in-from-top-2 duration-300 ${TONE[toast.type]}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <svg className={icon.className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon.d} />
          </svg>
        </div>
        <div className="flex-1 text-sm font-medium">{toast.message}</div>
        <button onClick={onClose} aria-label={t('common:close', 'Close')} className="flex-shrink-0 p-1 rounded-full hover:bg-black/10 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default PromotionToast;
