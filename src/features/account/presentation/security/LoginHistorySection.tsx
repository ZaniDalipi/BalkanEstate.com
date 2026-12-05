import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { LOGIN_HISTORY_PREVIEW } from '../../domain/loginHistory';
import LoginEntryCard from './LoginEntryCard';
import { useLoginHistory } from './useLoginHistory';

const BOX = 'bg-blue-50/60 backdrop-blur-sm border border-blue-200/50 rounded-2xl p-4';

/** The latest sign-in attempts, five at first. */
const LoginHistorySection: React.FC = () => {
  const { t } = useTranslation(['account']);
  const { data: history, isPending } = useLoginHistory();
  const [showAll, setShowAll] = useState(false);

  if (isPending || !history) {
    return <div className={BOX}><p className="text-sm text-blue-700">{t('security.loadingLoginHistory')}</p></div>;
  }
  const shown = showAll ? history : history.slice(0, LOGIN_HISTORY_PREVIEW);

  return (
    <div className={BOX}>
      <div className="flex items-start gap-3">
        <SoftIcon name="docCheck" className="w-6 h-6 flex-shrink-0" />
        <div className="flex-1">
          <h4 className="font-semibold text-blue-800 text-sm mb-2">{t('security.recentLoginActivity')}</h4>
          {history.length === 0 ? (
            <p className="text-sm text-blue-700">{t('security.noLoginHistory')}</p>
          ) : (
            <>
              <div className="space-y-2">
                {shown.map((entry, index) => <LoginEntryCard key={index} entry={entry} />)}
              </div>
              {history.length > LOGIN_HISTORY_PREVIEW && (
                <button type="button" onClick={() => setShowAll(s => !s)} className="mt-3 text-sm text-blue-700 hover:text-blue-800 font-medium">
                  {showAll ? t('security.showLess') : t('security.showAll', { count: history.length })}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginHistorySection;
