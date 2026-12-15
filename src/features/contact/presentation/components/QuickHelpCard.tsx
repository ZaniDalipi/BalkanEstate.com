import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

/** Links to the pages that answer the usual questions. */
const QuickHelpCard: React.FC = () => {
  const { t } = useTranslation('contact');
  return (
    <div className="glass-panel-light p-6">
      <h3 className="text-lg font-semibold text-neutral-900 mb-3">
        {t('contact:quickHelp.heading', 'Quick Help')}
      </h3>
      <ul className="space-y-3 text-sm text-neutral-600">
        <li className="flex items-start gap-2">
          <span className="text-primary mt-0.5 flex-shrink-0">&#8226;</span>
          <button
            onClick={() => navigate(paths.howItWorks())}
            className="text-left hover:text-primary transition-colors"
          >
            {t('contact:quickHelp.howItWorks', 'Learn how BalkanEstate works')}
          </button>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-primary mt-0.5 flex-shrink-0">&#8226;</span>
          <button
            onClick={() => navigate(paths.pricing())}
            className="text-left hover:text-primary transition-colors"
          >
            {t('contact:quickHelp.pricing', 'View our pricing plans')}
          </button>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-primary mt-0.5 flex-shrink-0">&#8226;</span>
          <button
            onClick={() => navigate(paths.agents())}
            className="text-left hover:text-primary transition-colors"
          >
            {t('contact:quickHelp.findAgent', 'Find a real estate agent')}
          </button>
        </li>
        <li className="flex items-start gap-2">
          <span className="text-primary mt-0.5 flex-shrink-0">&#8226;</span>
          <button
            onClick={() => navigate(paths.privacy())}
            className="text-left hover:text-primary transition-colors"
          >
            {t('contact:quickHelp.privacy', 'Read our privacy policy')}
          </button>
        </li>
      </ul>
    </div>
  );
};

export default QuickHelpCard;
