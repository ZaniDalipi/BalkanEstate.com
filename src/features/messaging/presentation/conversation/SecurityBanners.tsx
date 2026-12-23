import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** The "sensitive details" alert after a flagged message, and the standing safety notice. */
const SecurityBanners: React.FC<{ showAlert: boolean; warning: string | null }> = ({ showAlert, warning }) => {
  const { t } = useTranslation(['messages']);
  return (
    <>
      {showAlert && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-2 sm:p-3 flex items-start gap-2 animate-fade-in flex-shrink-0">
          <SoftIcon name="shield" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
          <div className="text-xs sm:text-sm text-yellow-800">
            <p className="font-semibold">{t('security.sensitiveInfoDetected')}</p>
            <p className="text-[10px] sm:text-xs mt-0.5">{t('security.sensitiveInfoMessage')}</p>
          </div>
        </div>
      )}
      {warning && (
        <div className="bg-blue-50 border-b border-blue-200 p-2 flex-shrink-0">
          <details className="cursor-pointer">
            <summary className="text-[10px] sm:text-xs text-blue-800 font-semibold flex items-center gap-1.5">
              <SoftIcon name="lock" className="w-4 h-4 sm:w-5 sm:h-5" />
              {t('security.noticeTitle')}
            </summary>
            <div className="mt-2 text-[10px] sm:text-xs text-blue-700 whitespace-pre-line">{warning}</div>
          </details>
        </div>
      )}
    </>
  );
};

export default SecurityBanners;
