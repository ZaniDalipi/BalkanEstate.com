import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MarketInsights } from '../../../domain/agentProfile';

interface Props {
  insights?: MarketInsights;
  onRequestMarketReport: () => void;
}

/** Active, sold and days to sell at a glance, and the market report link. */
const QuickStats: React.FC<Props> = ({ insights, onRequestMarketReport }) => {
  const { t } = useTranslation(['agents']);
  if (!insights || !(insights.totalSold > 0 || insights.totalActive > 0)) return null;
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 mt-6">
        <h3 className="text-lg font-bold text-gray-900 mb-3">{t('profilePage.insights.quickStats', 'Quick Stats')}</h3>
        <div className="space-y-2.5">
            <div className="flex justify-between items-center p-2.5 bg-green-50 rounded-lg">
                <span className="text-sm text-gray-700">{t('profilePage.insights.activeListings', 'Active Listings')}</span>
                <span className="font-bold text-green-700">{insights.totalActive}</span>
            </div>
            <div className="flex justify-between items-center p-2.5 bg-blue-50 rounded-lg">
                <span className="text-sm text-gray-700">{t('profilePage.insights.propertiesSold', 'Properties Sold')}</span>
                <span className="font-bold text-blue-700">{insights.totalSold}</span>
            </div>
            {insights.hasRealSalesData && insights.avgDaysToSell > 0 && (
            <div className="flex justify-between items-center p-2.5 bg-orange-50 rounded-lg">
                <span className="text-sm text-gray-700">{t('profilePage.insights.avgDaysToSell', 'Avg. Days to Sell')}</span>
                <span className="font-bold text-orange-700">{insights.avgDaysToSell} {t('profilePage.insights.days', 'days')}</span>
            </div>
            )}
        </div>
        <button
            onClick={onRequestMarketReport}
            className="w-full mt-3 text-center text-blue-600 hover:text-blue-700 font-semibold text-sm py-2"
        >
            {t('profilePage.insights.requestReport', 'Ask for a Market Report')} →
        </button>
    </div>
  );
};

export default QuickStats;
