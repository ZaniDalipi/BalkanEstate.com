import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgentStats } from '../../../../domain/agentProfile';

interface Props {
  stats: AgentStats;
  activeCount: number;
}

/** Six figures: sold, active, rating, years, reviews, team. */
const PerformanceStats: React.FC<Props> = ({ stats, activeCount }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div>
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <SoftIcon name="trendUp" className="w-8 h-8" />
            {t('profilePage.performance.title')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                <div className="text-2xl font-bold text-blue-700">{stats.totalSales}</div>
                <div className="text-xs font-semibold text-blue-800">{t('profilePage.performance.sold')}</div>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                <div className="text-2xl font-bold text-green-700">{activeCount}</div>
                <div className="text-xs font-semibold text-green-800">{t('profilePage.performance.active')}</div>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                <div className="text-2xl font-bold text-purple-700">{stats.rating.toFixed(1)}</div>
                <div className="text-xs font-semibold text-purple-800">{t('profilePage.performance.rating')}</div>
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border border-orange-200">
                <div className="text-2xl font-bold text-orange-700">{stats.yearsExperience}+</div>
                <div className="text-xs font-semibold text-orange-800">{t('profilePage.performance.years')}</div>
            </div>
            <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border border-red-200">
                <div className="text-2xl font-bold text-red-700">{stats.reviews}</div>
                <div className="text-xs font-semibold text-red-800">{t('profilePage.performance.reviews')}</div>
            </div>
            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
                <div className="text-2xl font-bold text-indigo-700">{stats.teamMembers}</div>
                <div className="text-xs font-semibold text-indigo-800">{t('profilePage.performance.team')}</div>
            </div>
        </div>
    </div>
  );
};

export default PerformanceStats;
