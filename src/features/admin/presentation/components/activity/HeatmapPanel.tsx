import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { HeatmapData } from '../../hooks/useActivityLog';

// ============================================================================
// Heatmap Panel
// ============================================================================

export interface HeatmapPanelProps {
  heatmapData: HeatmapData | null;
}

export const HeatmapPanel: React.FC<HeatmapPanelProps> = ({ heatmapData }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
  <div className="space-y-6">
    {/* Subscription Funnel */}
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <SoftIcon name="chart" className="w-6 h-6 flex-shrink-0" />
        {t('admin:activityLog.subscriptionFunnel')}
      </h3>
      <div className="space-y-3">
        {[
          { label: t('admin:activityLog.pricingPageViews'), value: heatmapData?.subscriptionFunnel?.pricingPageViews || 0, color: 'bg-blue-500' },
          { label: t('admin:activityLog.subscribeButtonClicks'), value: heatmapData?.subscriptionFunnel?.subscribeButtonClicks || 0, color: 'bg-indigo-500' },
          { label: t('admin:activityLog.modalOpened'), value: heatmapData?.subscriptionFunnel?.modalOpened || 0, color: 'bg-purple-500' },
          { label: t('admin:activityLog.checkoutStarted'), value: heatmapData?.subscriptionFunnel?.checkoutStarted || 0, color: 'bg-violet-500' },
          { label: t('admin:activityLog.completed'), value: heatmapData?.subscriptionFunnel?.completed || 0, color: 'bg-emerald-500' },
        ].map((step, index) => {
          const maxValue = heatmapData?.subscriptionFunnel?.pricingPageViews || 1;
          const percentage = Math.round((step.value / maxValue) * 100);
          return (
            <div key={step.label} className="flex items-center gap-4">
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-600">
                {index + 1}
              </div>
              <div className="flex-1">
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium text-gray-700">{step.label}</span>
                  <span className="text-sm font-bold text-gray-900">{step.value}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`${step.color} h-2 rounded-full transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
              <span className="text-xs text-gray-500 w-12 text-right">{percentage}%</span>
            </div>
          );
        })}
      </div>
    </div>

    {/* Top Pages */}
    <div className="grid md:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <SoftIcon name="globe" className="w-6 h-6 flex-shrink-0" />
          {t('admin:activityLog.topPages')}
        </h3>
        {!heatmapData?.pageViews?.length ? (
          <p className="text-gray-500 text-center py-4">{t('admin:activityLog.noPageViewData')}</p>
        ) : (
          <div className="space-y-2">
            {heatmapData.pageViews.slice(0, 8).map((page, index) => (
              <div key={page.path} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-400 w-6">{index + 1}.</span>
                  <span className="text-sm font-medium text-gray-700 truncate max-w-[180px]">
                    {page.path || '/'}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500">{page.uniqueVisitors} {t('admin:activityLog.users')}</span>
                  <span className="text-sm font-bold text-gray-900">{page.views} {t('admin:activityLog.views')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <SoftIcon name="target" className="w-6 h-6 flex-shrink-0" />
          {t('admin:activityLog.topButtonClicks')}
        </h3>
        {!heatmapData?.buttonClicks?.length ? (
          <p className="text-gray-500 text-center py-4">{t('admin:activityLog.noButtonClickData')}</p>
        ) : (
          <div className="space-y-2">
            {heatmapData.buttonClicks.slice(0, 8).map((click, index) => (
              <div key={`${click.button}-${click.page}`} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-400 w-6">{index + 1}.</span>
                  <div>
                    <span className="text-sm font-medium text-gray-700">{click.button}</span>
                    <span className="text-xs text-gray-400 block">{click.page}</span>
                  </div>
                </div>
                <span className="text-sm font-bold text-gray-900">{click.clicks}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

    {/* Device Breakdown & User Flows */}
    <div className="grid md:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <SoftIcon name="desktop" className="w-6 h-6 flex-shrink-0" />
          {t('admin:activityLog.deviceBreakdown')}
        </h3>
        {!heatmapData?.deviceBreakdown || Object.keys(heatmapData.deviceBreakdown).length === 0 ? (
          <p className="text-gray-500 text-center py-4">{t('admin:activityLog.noDeviceData')}</p>
        ) : (
          <div className="space-y-4">
            {Object.entries(heatmapData.deviceBreakdown).map(([device, count]) => {
              const total = Object.values(heatmapData.deviceBreakdown).reduce((a, b) => a + b, 0);
              const percentage = Math.round((count / total) * 100);
              return (
                <div key={device} className="flex items-center gap-4">
                  <SoftIcon
                    name={device === 'mobile' || device === 'tablet' ? 'phone' : 'desktop'}
                    className="w-9 h-9 flex-shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700 capitalize">{device}</span>
                      <span className="text-sm font-bold text-gray-900">{percentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-indigo-500 h-2 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <SoftIcon name="trendUp" className="w-6 h-6 flex-shrink-0" />
          {t('admin:activityLog.commonUserFlows')}
        </h3>
        {!heatmapData?.userFlows?.length ? (
          <p className="text-gray-500 text-center py-4">{t('admin:activityLog.noUserFlowData')}</p>
        ) : (
          <div className="space-y-2">
            {heatmapData.userFlows.slice(0, 5).map((flow, index) => (
              <div key={flow.flow} className="p-3 bg-gray-50 rounded-lg">
                <div className="flex justify-between items-start mb-1">
                  <span className="text-xs font-medium text-gray-500">{t('admin:ui.activityLogContent.flow', 'Flow #')}{index + 1}</span>
                  <span className="text-sm font-bold text-gray-900">{flow.count} {t('admin:activityLog.sessions')}</span>
                </div>
                <p className="text-xs text-gray-600 font-mono">{flow.flow}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

    {/* Improvement Suggestions */}
    <div className="bg-blue-50 rounded-xl shadow-sm p-6 border border-indigo-100">
      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <SoftIcon name="lightbulb" className="w-6 h-6 flex-shrink-0" />
        {t('admin:activityLog.suggestionsForImprovement')}
      </h3>
      <div className="grid md:grid-cols-2 gap-4">
        {heatmapData?.subscriptionFunnel && (
          <>
            {heatmapData.subscriptionFunnel.pricingPageViews > 0 &&
             heatmapData.subscriptionFunnel.subscribeButtonClicks < heatmapData.subscriptionFunnel.pricingPageViews * 0.1 && (
              <div className="bg-white/80 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-1">{t('admin:activityLog.lowButtonClickRate')}</h4>
                <p className="text-sm text-gray-600">
                  {t('admin:activityLog.lowButtonClickRateDesc', { percentage: Math.round((heatmapData.subscriptionFunnel.subscribeButtonClicks / heatmapData.subscriptionFunnel.pricingPageViews) * 100) })}
                </p>
              </div>
            )}
            {heatmapData.subscriptionFunnel.modalOpened > 0 &&
             heatmapData.subscriptionFunnel.completed < heatmapData.subscriptionFunnel.modalOpened * 0.2 && (
              <div className="bg-white/80 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-1">{t('admin:activityLog.checkoutDropOff')}</h4>
                <p className="text-sm text-gray-600">
                  {t('admin:activityLog.checkoutDropOffDesc')}
                </p>
              </div>
            )}
          </>
        )}
        {heatmapData?.deviceBreakdown?.mobile && heatmapData.deviceBreakdown.mobile > (heatmapData.deviceBreakdown.desktop || 0) && (
          <div className="bg-white/80 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-1">{t('admin:activityLog.mobileFirstUsers')}</h4>
            <p className="text-sm text-gray-600">
              {t('admin:activityLog.mobileFirstUsersDesc')}
            </p>
          </div>
        )}
        <div className="bg-white/80 rounded-lg p-4">
          <h4 className="font-medium text-gray-900 mb-1">{t('admin:activityLog.abTesting')}</h4>
          <p className="text-sm text-gray-600">
            {t('admin:activityLog.abTestingDesc')}
          </p>
        </div>
      </div>
    </div>
  </div>
  );
};
