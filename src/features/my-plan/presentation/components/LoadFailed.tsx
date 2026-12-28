import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/shared/components/ui/Button';

/** Something of the plan could not be read. */
const LoadFailed: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
  const { t } = useTranslation(['myPlan', 'common']);
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-red-700">{t('myPlan:loadFailed', 'Your listings could not be loaded. Check your connection.')}</p>
      <Button variant="outline" onClick={onRetry} className="bg-white sm:min-h-[44px]">{t('common:tryAgain', 'Try Again')}</Button>
    </div>
  );
};

export default LoadFailed;
