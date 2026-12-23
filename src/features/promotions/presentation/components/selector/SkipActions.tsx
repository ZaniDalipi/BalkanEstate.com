import React from 'react';
import { useTranslation } from 'react-i18next';

/** Before a tier is chosen: back to the listing form, or go on without promoting. */
const SkipActions: React.FC<{ onBack?: () => void; onSkip: () => void; disabled: boolean; pending: boolean }> = ({ onBack, onSkip, disabled, pending }) => {
  const { t } = useTranslation(['common']);
  const button = 'px-6 py-2.5 bg-white border border-neutral-300 text-neutral-700 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors disabled:opacity-50';
  return (
    <div className="text-center space-y-3">
      {onBack && (
        <button onClick={onBack} disabled={disabled} className={`${button} mr-3`}>
          {t('common:promotions.backToForm')}
        </button>
      )}
      <button onClick={onSkip} disabled={disabled} className={button}>
        {pending ? t('common:promotions.postWithoutPromotion') : t('common:promotions.skipForNow')}
      </button>
      {pending && <p className="text-xs text-neutral-500 mt-2">{t('common:promotions.promoteFromDashboard')}</p>}
    </div>
  );
};

export default SkipActions;
