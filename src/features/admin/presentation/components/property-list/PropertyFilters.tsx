import React from 'react';
import { useTranslation } from 'react-i18next';
import { PROPERTY_TYPE_OPTIONS } from '@/shared/constants/propertyTypes';
import { MagnifyingGlassIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { usePropertyManager } from '../../hooks/usePropertyManager';

/** Search, status, type and promotion filters. */
const PropertyFilters: React.FC<Pick<ReturnType<typeof usePropertyManager>, 'searchQuery' | 'setSearchQuery' | 'filterStatus' | 'setFilterStatus' | 'filterType' | 'setFilterType' | 'filterPromoted' | 'setFilterPromoted'>> = ({ searchQuery, setSearchQuery, filterStatus, setFilterStatus, filterType, setFilterType, filterPromoted, setFilterPromoted }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="bg-white rounded-xl shadow-sm p-4">
      <div className="flex items-center gap-2 mb-4">
        <SoftIcon name="filter" className="w-6 h-6 flex-shrink-0" />
        <span className="font-medium text-gray-700">{t('admin:ui.propertyManager.filters', 'Filters')}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('admin:ui.propertyManager.searchProperties', 'Search properties...')}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">{t('admin:ui.propertyManager.allStatuses', 'All Statuses')}</option>
          <option value="active">{t('admin:ui.propertyManager.active', 'Active')}</option>
          <option value="pending">{t('admin:ui.propertyManager.pending', 'Pending')}</option>
          <option value="sold">{t('admin:ui.propertyManager.sold', 'Sold')}</option>
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">{t('admin:ui.propertyManager.allTypes', 'All Types')}</option>
          {PROPERTY_TYPE_OPTIONS.map(option => (
            <option key={option.value} value={option.value}>{option.fallback}</option>
          ))}
        </select>
        <select
          value={filterPromoted}
          onChange={(e) => setFilterPromoted(e.target.value)}
          className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">{t('admin:ui.propertyManager.allProperties', 'All Properties')}</option>
          <option value="true">{t('admin:ui.propertyManager.promotedOnly', 'Promoted Only')}</option>
          <option value="false">{t('admin:ui.propertyManager.notPromoted', 'Not Promoted')}</option>
        </select>
      </div>
    </div>
  );
};

export default PropertyFilters;
