import React from 'react';
import { useTranslation } from 'react-i18next';
import { trackedButtonName } from '@/src/shared/analytics/trackedButtons';
import type { HeatmapData } from '../useActivityLog';
import HeatmapFunnel from './HeatmapFunnel';
import HeatmapList from './HeatmapList';

/** Addresses can hold letters of our languages in coded form; an address that cannot be read stays as it is. */
export const readablePath = (path: string): string => {
  try { return decodeURIComponent(path); } catch { return path; }
};

const HeatmapCards: React.FC<{ data: HeatmapData }> = ({ data }) => {
  const { t } = useTranslation(['admin']);
  const devices: Record<string, string> = {
    desktop: t('admin:heatmap.devices.desktop', 'Computer'),
    tablet: t('admin:heatmap.devices.tablet', 'Tablet'),
    mobile: t('admin:heatmap.devices.mobile', 'Phone'),
  };
  const views = t('admin:ui.interactionHeatmap.views', 'views');
  const deviceTotal = Object.values(data.deviceBreakdown).reduce((sum, count) => sum + count, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <HeatmapFunnel funnel={data.subscriptionFunnel} />
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <HeatmapList
          title={t('admin:analytics.topPages', 'Top Pages')} unit={views} empty={t('admin:analytics.noPageData', 'No page view data available')}
          rows={data.pageViews.map((page) => ({ key: page.path, name: readablePath(page.path), detail: `${page.uniqueVisitors.toLocaleString()} ${t('admin:ui.interactionHeatmap.uniqueVisitors', 'unique visitors')}`, count: page.views }))}
        />
        <HeatmapList
          title={t('admin:analytics.topButtonClicks', 'Top Button Clicks')} unit={t('admin:ui.interactionHeatmap.clicks', 'clicks')} empty={t('admin:analytics.noButtonData', 'No button click data available')}
          rows={data.buttonClicks.map(({ button, page, clicks }) => ({ key: `${button} ${page}`, name: trackedButtonName(t, button), detail: `${t('admin:ui.interactionHeatmap.on', 'on')} ${readablePath(page)}`, count: clicks }))}
        />
        <HeatmapList
          title={t('admin:analytics.deviceBreakdown', 'Device Breakdown')} unit={views} empty={t('admin:analytics.noDeviceData', 'No device data available')}
          rows={Object.entries(data.deviceBreakdown).sort(([, a], [, b]) => b - a).map(([device, count]) => ({ key: device, name: devices[device] ?? device, detail: `${Math.round((count / deviceTotal) * 100)}%`, count }))}
        />
        <HeatmapList
          title={t('admin:analytics.commonUserFlows', 'Common User Flows')} unit={t('admin:ui.interactionHeatmap.sessions', 'sessions')} empty={t('admin:analytics.noFlowData', 'No user flow data available')}
          rows={data.userFlows.map(({ flow, count }) => ({ key: flow, name: flow, count }))}
        />
      </div>
    </div>
  );
};

export default HeatmapCards;
