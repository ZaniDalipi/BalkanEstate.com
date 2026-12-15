import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** Accept the terms, privacy policy and refund policy before paying. */
const TermsCheckbox: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { termsAccepted, setTermsAccepted } = m;
  return (
    <>
      {/* Terms Acceptance Checkbox */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 sm:p-4">
        <label className="flex items-start gap-3 cursor-pointer group">
          <div className="relative flex-shrink-0 mt-0.5">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="w-4 h-4 sm:w-5 sm:h-5 rounded border-gray-300 text-primary focus:ring-primary focus:ring-offset-0 cursor-pointer"
            />
          </div>
          <span className="text-xs sm:text-sm text-gray-700 leading-relaxed">
            {t('payment:termsAcceptance.text')}{' '}
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
              {t('payment:termsAcceptance.terms')}
            </a>
            {', '}
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
              {t('payment:termsAcceptance.privacy')}
            </a>
            {', '}
            {t('payment:termsAcceptance.and')}{' '}
            <a href="/refund" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
              {t('payment:termsAcceptance.refund')}
            </a>
            {'.'}
          </span>
        </label>
      </div>
    </>
  );
};

export default TermsCheckbox;
