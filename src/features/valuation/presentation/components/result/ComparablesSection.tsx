import React, { Suspense, lazy } from 'react';
import { useTranslation } from 'react-i18next';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { GLASS_CARD, SHIMMER } from '../styles';
import { ComparablesList } from './ComparablesList';

const ComparablesMap = lazy(() => import('./ComparablesMap'));

export const ComparablesSection: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  if (v.comparables.length === 0) return null;
  const centre = v.lat !== undefined && v.lng !== undefined ? { lat: v.lat, lng: v.lng } : null;
  return (
    <section className={`${GLASS_CARD} space-y-4 p-5 sm:p-6`} aria-labelledby="v2-comps-title">
      <div>
        <h3 id="v2-comps-title" className="text-base font-bold text-neutral-900">{t('v2.comparables.title', 'Comparable properties')}</h3>
        <p className="mt-1 text-xs text-neutral-500">{t('v2.comparables.privacy', 'Positions are approximate to protect owners’ privacy. Asking prices are not sale prices.')}</p>
      </div>
      <Suspense fallback={<div className={`h-64 sm:h-80 ${SHIMMER}`} />}>
        <ComparablesMap items={v.comparables} centre={centre} label={t('v2.comparables.map', 'Map of comparable properties')} />
      </Suspense>
      <ComparablesList items={v.comparables} />
    </section>
  );
};
