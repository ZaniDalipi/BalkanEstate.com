import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AdminStats } from '../../../domain/adminStats';

/** What needs the admin: new inquiries, unverified users, active discounts. */
const AttentionPanel: React.FC<{ stats: AdminStats | null }> = ({ stats }) => {
  const { t } = useTranslation(['admin']);
  const alertStats = [
    {
      title: t('analyticsDashboard.newInquiries'),
      value: stats?.overview.newInquiries || 0,
      icon: <SoftIcon name="envelope" className="w-6 h-6 flex-shrink-0" />,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      isAlert: (stats?.overview.newInquiries || 0) > 0,
    },
    {
      title: t('analyticsDashboard.unverifiedUsers'),
      value: stats?.overview.unverifiedUsers || 0,
      icon: <SoftIcon name="shield" className="w-6 h-6 flex-shrink-0" />,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      isAlert: (stats?.overview.unverifiedUsers || 0) > 0,
    },
    {
      title: t('analyticsDashboard.activeDiscounts'),
      value: stats?.overview.activeDiscountCodes || 0,
      icon: <SoftIcon name="ticket" className="w-6 h-6 flex-shrink-0" />,
      color: 'text-pink-600',
      bgColor: 'bg-pink-50',
    },
  ];
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('analyticsDashboard.requiresAttention')}</h3>
      <div className="space-y-4">
        {alertStats.map((stat, index) => (
          <div
            key={index}
            className={`flex items-center justify-between p-4 rounded-xl ${stat.bgColor} ${stat.isAlert ? 'ring-2 ring-offset-2 ring-red-200' : ''}`}
          >
            <div className="flex items-center gap-3">
              {stat.icon}
              <span className="font-medium text-gray-900">{stat.title}</span>
            </div>
            <span className={`text-2xl font-bold ${stat.color}`}>
              {stat.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AttentionPanel;
