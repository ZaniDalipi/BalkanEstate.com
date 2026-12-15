import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/types';
import { ArrowRightIcon, DocumentTextIcon } from '@/constants';
import { formatPrice } from '@/utils/currency';
import { SoftIcon } from '@/src/shared/illustrations';
import type { MarketInsights } from '../../../../domain/agentProfile';

interface Props {
  agent: Agent;
  insights: MarketInsights;
  onRequestMarketReport: () => void;
}

/** The agent's listings in figures (active, sold, average price, days to sell, price range) and the market report button. */
const PropertyOverview: React.FC<Props> = ({ agent, insights, onRequestMarketReport }) => {
  const { t } = useTranslation(['agents']);
  if (!(insights.totalSold > 0 || insights.totalActive > 0 || insights.avgPrice > 0)) return null;
  return (
    <div>
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <SoftIcon name="chart" className="w-8 h-8" />
            {t('profilePage.insights.title', 'Property Overview')}
            {agent.city && <span className="text-sm font-normal text-gray-500 ml-1">- {agent.city}</span>}
        </h3>

        <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
                {/* Active Listings */}
                <div className="text-center p-3 rounded-lg bg-green-50 border border-green-100">
                    <div className="text-2xl font-bold text-green-700">{insights.totalActive}</div>
                    <div className="text-xs font-medium text-green-800 mt-1">{t('profilePage.insights.activeListings', 'Active Listings')}</div>
                </div>
                {/* Properties Sold */}
                <div className="text-center p-3 rounded-lg bg-blue-50 border border-blue-100">
                    <div className="text-2xl font-bold text-blue-700">{insights.totalSold}</div>
                    <div className="text-xs font-medium text-blue-800 mt-1">{t('profilePage.insights.propertiesSold', 'Properties Sold')}</div>
                </div>
                {/* Average Price */}
                {insights.avgPrice > 0 && (
                <div className="text-center p-3 rounded-lg bg-purple-50 border border-purple-100">
                    <div className="text-lg sm:text-xl font-bold text-purple-700 truncate">{formatPrice(insights.avgPrice, agent.country)}</div>
                    <div className="text-xs font-medium text-purple-800 mt-1">{t('profilePage.insights.avgPrice', 'Avg. Price')}</div>
                </div>
                )}
                {/* Avg Days to Sell */}
                {insights.hasRealSalesData && insights.avgDaysToSell > 0 && (
                <div className="text-center p-3 rounded-lg bg-orange-50 border border-orange-100">
                    <div className="text-2xl font-bold text-orange-700">{insights.avgDaysToSell}</div>
                    <div className="text-xs font-medium text-orange-800 mt-1">{t('profilePage.insights.avgDaysToSell', 'Avg. Days to Sell')}</div>
                </div>
                )}
            </div>

            {/* Price Range */}
            {insights.priceRange && insights.priceRange.min !== insights.priceRange.max && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100 mb-5">
                    <SoftIcon name="cash" className="w-6 h-6 flex-shrink-0" />
                    <div className="text-sm text-gray-700">
                        <span className="font-medium">{t('profilePage.insights.priceRange', 'Price Range')}:</span>{' '}
                        <span className="font-semibold text-gray-900">{formatPrice(insights.priceRange.min, agent.country)}</span>
                        {' - '}
                        <span className="font-semibold text-gray-900">{formatPrice(insights.priceRange.max, agent.country)}</span>
                    </div>
                </div>
            )}

            {/* Contact CTA */}
            <button
                onClick={onRequestMarketReport}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2 group"
            >
                <DocumentTextIcon className="w-5 h-5" />
                <span>{t('profilePage.insights.requestReport', 'Ask for a Market Report')}</span>
                <ArrowRightIcon className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
        </div>
    </div>
  );
};

export default PropertyOverview;
