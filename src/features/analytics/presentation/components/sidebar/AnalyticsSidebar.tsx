import React from 'react';
import type { DeviceBreakdown, TrafficSources } from '../../../domain/viewStats';
import NeedsAttentionCard from './NeedsAttentionCard';
import PlanCard from './PlanCard';
import PremiumCharts from './PremiumCharts';
import TopPerformersCard from './TopPerformersCard';
import type { SidebarProperty } from './sidebarTypes';

interface AnalyticsSidebarProps {
  topPerformers?: SidebarProperty[];
  needsAttention?: SidebarProperty[];
  deviceStats: DeviceBreakdown;
  trafficStats: TrafficSources;
  hourlyDistribution?: number[] | null;
  isPremium: boolean;
  onPropertyClick: (id: string) => void;
  onUpgradeClick: () => void;
}

/** The column beside the listings: best and weakest listings, Pro charts, the plan. */
const AnalyticsSidebar: React.FC<AnalyticsSidebarProps> = ({
  topPerformers, needsAttention, deviceStats, trafficStats, hourlyDistribution, isPremium, onPropertyClick, onUpgradeClick,
}) => (
  <div className="space-y-4">
    {topPerformers && topPerformers.length > 0 && (
      <TopPerformersCard topPerformers={topPerformers} onPropertyClick={onPropertyClick} />
    )}
    <PremiumCharts isPremium={isPremium} deviceStats={deviceStats} trafficStats={trafficStats} hourlyDistribution={hourlyDistribution} />
    {needsAttention && needsAttention.length > 0 && (
      <NeedsAttentionCard needsAttention={needsAttention} onPropertyClick={onPropertyClick} />
    )}
    <PlanCard isPremium={isPremium} onUpgradeClick={onUpgradeClick} />
  </div>
);

export default AnalyticsSidebar;
