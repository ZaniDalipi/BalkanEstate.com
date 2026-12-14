import React from 'react';
import { useTranslation } from 'react-i18next';

/** The subscription is loading. */
const LoadingView: React.FC = () => {
  const { t } = useTranslation('subscription');
  return (
    <div className="flex items-center justify-center py-16">
      <div className="text-center space-y-4">
        <div className="relative w-16 h-16 mx-auto">
          <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
        <p className="text-neutral-600 font-medium">{t('management.loading', 'Loading your subscription...')}</p>
      </div>
    </div>
  );
};

export default LoadingView;
