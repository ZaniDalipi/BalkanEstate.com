import React from 'react';
import { useTranslation } from 'react-i18next';

/** What happens next. */
const NextStepsCard: React.FC = () => {
  const { t } = useTranslation(['payment']);
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-left">
      <h3 className="font-semibold text-blue-900 mb-2">{t('success.whatsNext')}</h3>
      <ul className="text-sm text-blue-700 space-y-1">
        <li className="flex items-start gap-2">
          <span className="text-blue-500 mt-0.5">✓</span>
          <span>{t('success.subscriptionActive')}</span>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-blue-500 mt-0.5">✓</span>
          <span>{t('success.premiumAccess')}</span>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-blue-500 mt-0.5">✓</span>
          <span>{t('success.confirmationSent')}</span>
        </li>
      </ul>
    </div>
  );
};

export default NextStepsCard;
