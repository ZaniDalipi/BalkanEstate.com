import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChartBarIcon, EnvelopeIcon, EyeIcon, HeartIcon, HomeIcon } from '@/constants';
import { formatCountShort, formatEuroShort, type UserStats } from '../../domain/profileStats';
import StatCard from './StatCard';

const ICON = 'w-6 h-6';

/** Listings, views, saves and inquiries; an agent also sees sales and their value. */
const SellerStatCards: React.FC<{ stats: UserStats; isAgent: boolean }> = ({ stats, isAgent }) => {
  const { t } = useTranslation(['account']);
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={<HomeIcon className={ICON} />} label={t('account:statistics.activeListings')} value={stats.activeListings}
          subtext={t('account:statistics.totalCreated', { count: stats.totalListings })} color="from-blue-500 to-blue-600" />
        <StatCard icon={<EyeIcon className={ICON} />} label={t('account:statistics.totalViews')} value={formatCountShort(stats.totalViews)}
          subtext={t('account:statistics.acrossAllListings')} color="from-purple-500 to-purple-600" />
        <StatCard icon={<HeartIcon className={ICON} />} label={t('account:statistics.totalSaves')} value={formatCountShort(stats.totalSaves)}
          subtext={t('account:statistics.propertiesFavorited')} color="from-pink-500 to-pink-600" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={<EnvelopeIcon className={ICON} />} label={t('account:statistics.totalInquiries')} value={formatCountShort(stats.totalInquiries)}
          subtext={t('account:statistics.buyerMessagesReceived')} color="from-green-500 to-green-600" />
        {isAgent && (
          <>
            <StatCard icon={<HomeIcon className={ICON} />} label={t('account:statistics.propertiesSold')} value={stats.propertiesSold || 0}
              subtext={t('account:statistics.successfulSales')} color="from-orange-500 to-orange-600" />
            <StatCard icon={<ChartBarIcon className={ICON} />} label={t('account:statistics.totalSalesValue')} value={formatEuroShort(stats.totalSalesValue || 0)}
              subtext={t('account:statistics.lifetimeRevenue')} color="from-teal-500 to-teal-600" />
          </>
        )}
      </div>
    </>
  );
};

export default SellerStatCards;
