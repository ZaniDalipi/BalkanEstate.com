import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** The plan is created: a short note before the dialog closes. */
export const FeaturedPurchaseSuccess: React.FC = () => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="text-center py-8">
      <SoftIcon name="check" className="w-16 h-16 mx-auto mb-4" />
      <h3 className="text-xl font-bold text-neutral-800 mb-2">
        {t('agencies:featuredDialog.subscriptionCreated', 'Subscription Created!')}
      </h3>
      <p className="text-neutral-600">
        {t('agencies:featuredDialog.agencyNowFeatured', 'Your agency is now featured. Redirecting...')}
      </p>
    </div>
  );
};
