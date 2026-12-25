import React from 'react';
import { useTranslation } from 'react-i18next';

/** While the plans load. */
export const PlansLoading: React.FC = () => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="flex items-center justify-center py-8">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      <span className="ml-3 text-neutral-600">{t('agencies:featuredDialog.loadingPricing', 'Loading pricing...')}</span>
    </div>
  );
};
