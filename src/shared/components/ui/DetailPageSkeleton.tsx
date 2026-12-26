import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePageSpinner } from './pageSpinnerStore';

const BLOCK = 'animate-shimmer rounded-xl bg-neutral-200';

/**
 * Shown from the tap until a listing or an agency has loaded: its cover, its
 * name, a few facts, and cards beside the contact column, so that the page
 * seems to fill in instead of the tap doing nothing.
 */
export const DetailPageSkeleton: React.FC = () => {
  const { t } = useTranslation(['common']);
  // The small navigation circle has nothing to add to this.
  usePageSpinner(true);
  return (
    <div role="status" aria-busy="true" aria-label={t('common:loading', 'Loading...')} className="min-h-screen w-full bg-neutral-50 animate-fade-in">
      <div className="h-56 w-full animate-shimmer bg-neutral-200 sm:h-72 lg:h-96" />
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative -mt-12 flex items-end gap-4 rounded-3xl bg-white p-4 shadow-lg sm:p-6">
          <div className={`${BLOCK} h-20 w-20 flex-shrink-0 sm:h-28 sm:w-28`} />
          <div className="min-w-0 flex-1 space-y-3">
            <div className={`${BLOCK} h-6 w-3/4 sm:h-8 sm:w-1/2`} />
            <div className={`${BLOCK} h-4 w-1/2 sm:w-1/3`} />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((n) => <div key={n} className={`${BLOCK} h-20`} />)}
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {[1, 2, 3, 4].map((n) => <div key={n} className={`${BLOCK} h-56`} />)}
          </div>
          <div className={`${BLOCK} hidden h-80 lg:block`} />
        </div>
      </div>
    </div>
  );
};

export default DetailPageSkeleton;
