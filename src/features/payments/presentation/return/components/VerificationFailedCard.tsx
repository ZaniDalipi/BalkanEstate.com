import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';

/** The payment could not be verified: why, and the way to the account. */
const VerificationFailedCard: React.FC<{ error: string; onReturn: () => void }> = ({ error, onReturn }) => {
  const { t } = useTranslation(['payment']);
  const handleReturnHome = onReturn;
  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
        <SoftIcon name="xmark" className="w-16 h-16 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-neutral-800 mb-2">{t('success.verificationFailed')}</h2>
        <p className="text-neutral-600 mb-6">{error}</p>
        <button
          onClick={handleReturnHome}
          className="bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors flex items-center gap-2 mx-auto"
          aria-label={t('success.returnToAccount')}
        >
          <ArrowLeftIcon className="w-5 h-5" />
          {t('success.returnToAccount')}
        </button>
      </div>
    </div>
  );
};

export default VerificationFailedCard;
