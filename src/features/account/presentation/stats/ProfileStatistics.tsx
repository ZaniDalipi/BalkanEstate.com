import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChartBarIcon } from '@/src/shared/icons';
import { canDownloadSales } from '../../domain/profileStats';
import AgencyPerformanceCard from './AgencyPerformanceCard';
import SalesHistorySection from './SalesHistorySection';
import SellerStatCards from './SellerStatCards';
import StatsSkeleton from './StatsSkeleton';
import type { StatsUser } from './statsUser';
import { useProfileStats } from './useProfileStats';
import { useSalesHistory } from './useSalesHistory';

const REFRESH = 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15';

/** The Performance tab: a seller's numbers, an agent's agency and sales history; buyers are told it's for sellers. */
const ProfileStatistics: React.FC<{ user: StatsUser }> = ({ user }) => {
  const { t } = useTranslation(['account', 'common']);
  const { stats, loading, subscription, syncing, refresh } = useProfileStats(user);
  const sales = useSalesHistory(user.id);

  if (loading || !stats) return <StatsSkeleton />;
  const isAgent = user.role === 'agent';
  const isSeller = isAgent || user.role === 'private_seller';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ChartBarIcon className="w-8 h-8 text-primary" />
          <h2 className="text-2xl font-bold text-neutral-800">{t('account:statistics.title')}</h2>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={syncing}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title={t('account:statistics.refreshTitle')}
        >
          <svg className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={REFRESH} />
          </svg>
          {syncing ? t('account:statistics.syncing') : t('account:statistics.refresh')}
        </button>
      </div>

      {isSeller ? (
        <>
          <SellerStatCards stats={stats} isAgent={isAgent} />
          {isAgent && user.agencyName && (
            <AgencyPerformanceCard agencyName={user.agencyName} licenseVerified={user.licenseVerified} licenseNumber={user.licenseNumber} />
          )}
          {(stats.propertiesSold || 0) > 0 && (
            <SalesHistorySection sales={sales} canDownload={canDownloadSales(user, subscription, new Date())} />
          )}
        </>
      ) : (
        <div className="p-8 text-center bg-neutral-50 rounded-xl border-2 border-dashed border-neutral-300">
          <ChartBarIcon className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-neutral-700 mb-2">{t('account:statistics.availableForSellers')}</h3>
          <p className="text-neutral-500">{t('account:statistics.switchToSellerRole')}</p>
        </div>
      )}
    </div>
  );
};

export default ProfileStatistics;
