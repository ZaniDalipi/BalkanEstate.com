import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ProgressPhase } from '../../../domain/progressView';

interface Props {
  isRunning: boolean;
  phase: ProgressPhase;
  onClose: () => void;
  onMinimize: () => void;
  onRetry?: () => void;
}

/** Minimize while running; afterwards close, or try again after an error. */
const ProgressFooter: React.FC<Props> = ({ isRunning, phase, onClose, onMinimize, onRetry }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  return (
    <div className="flex items-center justify-end gap-2 pt-1">
      {isRunning ? (
        <button type="button" onClick={onMinimize}
                className="px-5 py-2 text-sm font-semibold rounded-xl bg-primary text-white hover:bg-primary-dark transition-colors shadow-sm">
          {t('listingFeeds:minimizeAndUseApp')}
        </button>
      ) : (
        <>
          {phase === 'error' && onRetry && (
            <button type="button" onClick={() => { onClose(); onRetry(); }}
                    className="px-4 py-2 text-sm font-semibold rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors">
              {t('common:tryAgain', 'Try again')}
            </button>
          )}
          <button type="button" onClick={onClose}
                  className="px-5 py-2 text-sm font-semibold rounded-xl bg-primary text-white hover:bg-primary-dark transition-colors shadow-sm">
            {t('common:close')}
          </button>
        </>
      )}
    </div>
  );
};

export default ProgressFooter;
