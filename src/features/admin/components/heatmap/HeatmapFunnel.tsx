import React from 'react';
import { useTranslation } from 'react-i18next';
import type { HeatmapData } from '../useActivityLog';

const HUNDRED = 100;

/** How many of those who chose a plan bought it; unknown while nobody chose one. */
export const conversionRate = ({ completed, subscribeButtonClicks }: HeatmapData['subscriptionFunnel']): string =>
  subscribeButtonClicks > 0 ? `${Math.min(HUNDRED, (completed / subscribeButtonClicks) * HUNDRED).toFixed(1)}%` : '–';

/** The steps to a paid plan, from looking at the prices to having bought it. */
const HeatmapFunnel: React.FC<{ funnel: HeatmapData['subscriptionFunnel'] }> = ({ funnel }) => {
  const { t } = useTranslation(['admin']);
  const steps = [
    { value: funnel.pricingPageViews, label: t('admin:analytics.pricingPageViews', 'Pricing Page Views'), color: 'bg-blue-50 text-blue-600' },
    { value: funnel.subscribeButtonClicks, label: t('admin:analytics.subscribeButtonClicks', 'Subscribe Button Clicks'), color: 'bg-green-50 text-green-600' },
    { value: funnel.modalOpened, label: t('admin:analytics.modalOpened', 'Modal Opened'), color: 'bg-purple-50 text-purple-600' },
    { value: funnel.checkoutStarted, label: t('admin:analytics.checkoutStarted', 'Checkout Started'), color: 'bg-orange-50 text-orange-600' },
    { value: funnel.completed, label: t('admin:analytics.completed', 'Completed'), color: 'bg-red-50 text-red-600' },
  ];
  return (
    <section className="rounded-xl bg-white p-4 shadow-sm sm:p-6">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">{t('admin:analytics.subscriptionFunnel', 'Subscription Funnel')}</h3>
      <ol className="grid grid-cols-2 gap-3 md:grid-cols-3 sm:gap-4">
        {steps.map(({ value, label, color }, index) => (
          <li key={label} className={`rounded-lg p-3 text-center sm:p-4 ${color}`}>
            <p className="text-2xl font-bold">{value.toLocaleString()}</p>
            <p className="mt-2 text-sm text-gray-600">{index + 1}. {label}</p>
          </li>
        ))}
        <li className="rounded-lg bg-indigo-50 p-3 text-center text-indigo-600 sm:p-4">
          <p className="text-2xl font-bold">{conversionRate(funnel)}</p>
          <p className="mt-2 text-sm text-gray-600">{t('admin:analytics.conversionRate', 'Conversion Rate')}</p>
          <p className="mt-1 text-xs text-gray-500">{t('admin:ui.interactionHeatmap.clicksToCompletion', 'Clicks to Completion')}</p>
        </li>
      </ol>
    </section>
  );
};

export default HeatmapFunnel;
