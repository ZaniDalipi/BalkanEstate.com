import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminSection } from './useAdminSection';
import type { ValuationAnalytics } from './adminTypes';
import { BucketList, StatGrid } from './StatGrid';
import { SHIMMER } from '../styles';
import { useAdminLabels } from './useAdminLabels';

export const ValuationAnalyticsTab: React.FC = () => {
  const { t } = useTranslation('valuation');
  const q = useAdminSection<ValuationAnalytics>('valuations');
  const l = useAdminLabels();
  if (q.isLoading) return <div className={`h-48 ${SHIMMER}`} />;
  if (!q.data) return <p role="alert" className="text-sm text-red-700">{t('v2.admin.loadError', 'Could not load this section.')}</p>;
  const d = q.data;
  return (
    <div className="space-y-4">
      <StatGrid items={[
        [t('v2.admin.total', 'Valuations'), d.totalValuations],
        [t('v2.admin.users', 'Signed-in users'), d.uniqueSignedInUsers],
        [t('v2.admin.avgComparables', 'Avg. independent comparables'), d.averageIndependentComparables ?? '—'],
        [t('v2.admin.insufficient', 'Insufficient-data locations'), d.insufficientLocations.length],
      ]} />
      <div className={`rounded-2xl p-4 text-sm ring-1 ${d.accuracy.verified ? 'bg-emerald-50 ring-emerald-200' : 'bg-amber-50 ring-amber-200'}`}>
        <p className="font-semibold">{d.accuracy.verified ? t('v2.admin.accuracyVerified', 'Accuracy measured on verified sales') : t('v2.admin.accuracyUnverified', 'Transaction accuracy is unverified')}</p>
        {d.accuracy.note && <p className="mt-1 text-neutral-700">{d.accuracy.note}</p>}
        {d.accuracy.verified && d.accuracy.overall && (
          <p className="mt-1 tabular-nums">{Object.entries(d.accuracy.overall).map(([k, v]) => `${k}: ${v ?? '—'}`).join(' · ')}</p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <BucketList title={t('v2.admin.byCountry', 'By country')} items={d.byCountry} label={l.country} />
        <BucketList title={t('v2.admin.byStatus', 'By status')} items={d.byStatus} label={l.status} />
        <BucketList title={t('v2.admin.byQuality', 'By evidence quality')} items={d.byQuality} label={l.quality} />
        <BucketList title={t('v2.admin.feedback', 'Owner feedback')} items={d.feedback} label={l.verdict} />
        <BucketList title={t('v2.admin.gaps', 'Where data is missing')} items={d.insufficientLocations} />
      </div>
    </div>
  );
};
