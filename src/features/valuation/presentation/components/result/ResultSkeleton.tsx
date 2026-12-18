import React from 'react';
import { useTranslation } from 'react-i18next';
import { SHIMMER } from '../styles';

/** Placeholders shaped like the result while it loads or recalculates. */
export const ResultSkeleton: React.FC = () => {
  const { t } = useTranslation('valuation');
  return (
    <div className="space-y-4" role="status" aria-label={t('v2.result.loading', 'Calculating your estimate')}>
      <div className={`h-56 ${SHIMMER}`} />
      <div className={`h-40 ${SHIMMER}`} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={`h-28 ${SHIMMER}`} /><div className={`h-28 ${SHIMMER}`} />
      </div>
    </div>
  );
};
