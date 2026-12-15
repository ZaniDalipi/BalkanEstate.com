import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { DeviceBreakdown, TrafficSources } from '../../../domain/viewStats';
import DeviceChart from '../charts/DeviceChart';
import TrafficChart from '../charts/TrafficChart';
import { HourlyHeatmap } from '../charts/HourlyHeatmap';

interface PremiumChartsProps {
  isPremium: boolean;
  deviceStats: DeviceBreakdown;
  trafficStats: TrafficSources;
  hourlyDistribution?: number[] | null;
}

/** Devices, traffic sources and peak hours: Pro only. */
const PremiumCharts: React.FC<PremiumChartsProps> = ({ isPremium, deviceStats, trafficStats, hourlyDistribution }) => {
  const { t } = useTranslation(['analytics']);
  return (
    <>
      {isPremium && deviceStats && (
        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-4">
          <h3 className="font-bold text-neutral-900 text-sm mb-3 flex items-center gap-2">
            <SoftIcon name="desktop" className="h-5 w-5" />
            {t('analytics:sidebar.devices')}
          </h3>
          <DeviceChart
            desktop={deviceStats.desktop}
            mobile={deviceStats.mobile}
            tablet={deviceStats.tablet}
          />
        </div>
      )}

      {/* Traffic Sources (Premium) */}
      {isPremium && trafficStats && (
        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-4">
          <h3 className="font-bold text-neutral-900 text-sm mb-3 flex items-center gap-2">
            <SoftIcon name="globe" className="h-5 w-5" />
            {t('analytics:sidebar.traffic')}
          </h3>
          <TrafficChart
            direct={trafficStats.direct}
            search={trafficStats.search}
            social={trafficStats.social}
            email={trafficStats.email}
            other={trafficStats.other}
          />
        </div>
      )}

      {/* Hourly Activity Heatmap (Premium) */}
      {isPremium && hourlyDistribution && hourlyDistribution.length === 24 && (
        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-4">
          <h3 className="font-bold text-neutral-900 text-sm mb-3 flex items-center gap-2">
            <SoftIcon name="clock" className="h-5 w-5" />
            {t('analytics:sidebar.peakHours')}
          </h3>
          <HourlyHeatmap data={hourlyDistribution} />
        </div>
      )}
    </>
  );
};

export default PremiumCharts;
