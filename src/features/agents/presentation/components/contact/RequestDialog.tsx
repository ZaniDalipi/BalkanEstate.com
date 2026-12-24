import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';

interface Props {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** The frame of a request to the agent: a labelled modal with a close button; Esc closes it too. */
const RequestDialog: React.FC<Props> = ({ title, onClose, children }) => {
  const { t } = useTranslation(['common']);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEscapeLayer(panelRef, onClose);
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="bg-white rounded-2xl shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto dialog-fit"
      >
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h3 id={titleId} className="text-xl font-bold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close', 'Close')}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors"
          >
            <XMarkIcon className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export default RequestDialog;
