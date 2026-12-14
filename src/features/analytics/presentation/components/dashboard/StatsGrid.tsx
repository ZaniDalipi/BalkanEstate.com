import React from 'react';
import { useTranslation } from 'react-i18next';
import type { DashboardOverview } from '../../../domain/viewStats';
import StatCard from '../cards/StatCard';

interface StatsGridProps {
  overview: DashboardOverview | undefined;
  weeklyData: number[];
  isLoading: boolean;
}

/** The five headline numbers. */
const StatsGrid: React.FC<StatsGridProps> = ({ overview, weeklyData, isLoading }) => {
  const { t } = useTranslation(['analytics']);
  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
      <StatCard
        title={t('analytics:stats.today')}
        value={overview?.todayViews || 0}
        subtitle={t('analytics:stats.liveViews')}
        icon="clock"
        loading={isLoading}
        color="blue"
        delay={0}
      />
      <StatCard
        title={t('analytics:stats.weekly')}
        value={overview?.weeklyViews || 0}
        change={overview?.weeklyChange}
        icon="chart"
        loading={isLoading}
        color="purple"
        delay={100}
      />
      <StatCard
        title={t('analytics:stats.monthly')}
        value={overview?.monthlyViews || 0}
        change={overview?.monthlyChange}
        icon="eye"
        loading={isLoading}
        color="green"
        chartData={weeklyData}
        delay={200}
      />
      <StatCard
        title={t('analytics:stats.properties')}
        value={overview?.totalProperties || 0}
        subtitle={t('analytics:stats.activeProperties', { count: overview?.activeProperties || 0 })}
        icon="home"
        loading={isLoading}
        color="orange"
        delay={300}
      />
      <StatCard
        title={t('analytics:stats.avgPerProperty')}
        value={overview?.avgViewsPerProperty || 0}
        subtitle={t('analytics:stats.promoted', { count: overview?.promotedProperties || 0 })}
        icon="star"
        loading={isLoading}
        color="blue"
        delay={400}
      />
    </div>
  );
};

export default StatsGrid;
