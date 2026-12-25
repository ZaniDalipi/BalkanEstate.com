import React from 'react';
import { useTranslation } from 'react-i18next';
import { MagnifyingGlassIcon, ChevronDownIcon } from '@/src/shared/icons';
import { categoryColors } from './emailCategoryStyles';
import type { useEmailManager } from '../../hooks/useEmailManager';

/** Search, category and status filters, and the count per category. */
const EmailFilters: React.FC<Pick<ReturnType<typeof useEmailManager>, 'searchQuery' | 'setSearchQuery' | 'selectedCategory' | 'setSelectedCategory' | 'selectedStatus' | 'setSelectedStatus' | 'categoryStats'>> = ({ searchQuery, setSearchQuery, selectedCategory, setSelectedCategory, selectedStatus, setSelectedStatus, categoryStats }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
      <div className="flex flex-col md:flex-row gap-4">
        {/* Search */}
        <div className="flex-1 relative">
          <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder={t('admin:emailManager.searchEmails')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Category Filter */}
        <div className="relative">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="appearance-none pl-4 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white min-w-[160px]"
          >
            <option value="all">{t('admin:emailManager.allCategories')}</option>
            <option value="transactional">{t('admin:emailManager.transactional')}</option>
            <option value="marketing">{t('admin:emailManager.marketing')}</option>
            <option value="alerts">{t('admin:emailManager.alerts')}</option>
            <option value="notifications">{t('admin:emailManager.notifications')}</option>
            <option value="reports">{t('admin:emailManager.reports')}</option>
          </select>
          <ChevronDownIcon className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        {/* Status Filter */}
        <div className="relative">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="appearance-none pl-4 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white min-w-[140px]"
          >
            <option value="all">{t('admin:emailManager.allStatus')}</option>
            <option value="true">{t('admin:emailManager.active')}</option>
            <option value="false">{t('admin:emailManager.inactive')}</option>
          </select>
          <ChevronDownIcon className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Category Stats */}
      <div className="flex flex-wrap gap-2 mt-4">
        {Object.entries(categoryStats).map(([category, count]) => (
          <span
            key={category}
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              categoryColors[category]?.bg || 'bg-gray-50'
            } ${categoryColors[category]?.text || 'text-gray-700'}`}
          >
            {category}: {count}
          </span>
        ))}
      </div>
    </div>
  );
};

export default EmailFilters;
