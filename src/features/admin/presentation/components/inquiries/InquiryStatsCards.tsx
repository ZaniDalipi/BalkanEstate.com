import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { InquiryStats } from '../../../domain/adminInquiry';

/** The inbox counts: total, new, today and this week. */
const InquiryStatsCards: React.FC<{ stats: InquiryStats }> = ({ stats }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">{t('admin:inquiries.totalInquiries')}</p>
            <p className="text-2xl font-bold text-gray-900">{stats.overview.totalInquiries}</p>
          </div>
          <SoftIcon name="envelope" className="w-10 h-10 flex-shrink-0" />
        </div>
      </div>
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">{t('admin:inquiries.newUnread')}</p>
            <p className="text-2xl font-bold text-blue-600">{stats.overview.newInquiries}</p>
          </div>
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-bold">{stats.overview.newInquiries}</span>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">{t('admin:inquiries.today')}</p>
            <p className="text-2xl font-bold text-green-600">{stats.overview.todayInquiries}</p>
          </div>
          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
            <span className="text-green-600 font-bold">+{stats.overview.todayInquiries}</span>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">{t('admin:inquiries.thisWeek')}</p>
            <p className="text-2xl font-bold text-purple-600">{stats.overview.weekInquiries}</p>
          </div>
          <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
            <span className="text-purple-600 font-bold">{stats.overview.weekInquiries}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InquiryStatsCards;
