import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminSection } from './useAdminSection';
import type { MoneyBucket, ReferralAnalytics } from './adminTypes';
import { StatGrid } from './StatGrid';
import { SHIMMER } from '../styles';
import { useAdminLabels } from './useAdminLabels';

const pct = (n: number | null | undefined) => (n === null || n === undefined ? '—' : `${Math.round(n * 1000) / 10}%`);

/** Collected and projected revenue are shown apart and never added up. */
export const ReferralAnalyticsTab: React.FC = () => {
  const { t } = useTranslation('valuation');
  const l = useAdminLabels();
  const money = (b: MoneyBucket[]) => (b.length ? b.map((x) => l.money(x.minor, x._id ?? 'EUR')).join(' · ') : l.money(0));
  const q = useAdminSection<ReferralAnalytics>('referrals');
  if (q.isLoading) return <div className={`h-48 ${SHIMMER}`} />;
  if (!q.data) return <p role="alert" className="text-sm text-red-700">{t('v2.admin.loadError', 'Could not load this section.')}</p>;
  const d = q.data;
  return (
    <div className="space-y-4">
      <StatGrid items={[
        [t('v2.admin.requests', 'Consultation requests'), d.consultationRequests],
        [t('v2.admin.referrals', 'Referrals'), d.referrals],
        [t('v2.admin.acceptance', 'Acceptance rate'), pct(d.rates.acceptance)],
        [t('v2.admin.disputes', 'Open disputes'), d.openDisputes],
        [t('v2.admin.contactRate', 'Contact rate'), pct(d.rates.contact)],
        [t('v2.admin.listingRate', 'Listing acquisition'), pct(d.rates.listingAcquisition)],
        [t('v2.admin.conversion', 'Sale conversion'), pct(d.rates.conversion)],
        [t('v2.admin.funnelPaid', 'Paid'), d.funnel.paid ?? 0],
      ]} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-900/5">
          <p className="text-xs text-neutral-500">{t('v2.admin.collected', 'Collected revenue')}</p>
          <p className="mt-1 text-lg font-bold tabular-nums">{money(d.revenue.collected)}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-900/5">
          <p className="text-xs text-neutral-500">{t('v2.admin.projected', 'Projected (confirmed, not yet paid)')}</p>
          <p className="mt-1 text-lg font-bold tabular-nums">{money(d.revenue.projectedUnpaid)}</p>
        </div>
      </div>
      <p className="text-xs text-neutral-500">{t('v2.admin.revenueNote', 'Collected = paid invoices. Projected = confirmed fees not yet paid. They are never added together.')}</p>
    </div>
  );
};
