import React from 'react';
import { useTranslation } from 'react-i18next';

const BLOCK = 'rounded-2xl bg-neutral-200 animate-shimmer motion-reduce:animate-none';

/** Shaped like the plan card and what the plan includes. */
export const OwnPlanLoading: React.FC = () => {
  const { t } = useTranslation('subscription');
  return (
    <div role="status" aria-label={t('management.loading', 'Loading your subscription...')} className="space-y-6">
      <div className={`${BLOCK} h-56`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((n) => <div key={n} className={`${BLOCK} h-20`} />)}
      </div>
    </div>
  );
};

export const OwnPlanFailed: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
  const { t } = useTranslation('subscription');
  return (
    <div role="alert" className="mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
      <p className="text-red-800">{t('management.loadFailed', 'Your plan could not be loaded. Please try again.')}</p>
      <button type="button" onClick={onRetry} className="mt-4 min-h-[44px] rounded-xl bg-primary px-6 font-semibold text-white">
        {t('management.retry', 'Try again')}
      </button>
    </div>
  );
};
