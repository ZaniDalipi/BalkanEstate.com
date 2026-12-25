import React from 'react';
import { useTranslation } from 'react-i18next';
import { MagnifyingGlassIcon } from '@/src/shared/icons';
import type { useInquiryManager } from '../../hooks/useInquiryManager';

/** The inbox title, search, type and status filters, and the bulk actions for a selection. */
const InquiryToolbar: React.FC<Pick<ReturnType<typeof useInquiryManager>, 'totalInquiries' | 'searchQuery' | 'setSearchQuery' | 'filterType' | 'setFilterType' | 'filterStatus' | 'setFilterStatus' | 'selectedIds' | 'handleBulkStatusUpdate'>> = ({ totalInquiries, searchQuery, setSearchQuery, filterType, setFilterType, filterStatus, setFilterStatus, selectedIds, handleBulkStatusUpdate }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="border-b border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{t('admin:inquiries.title')}</h2>
          <p className="text-sm text-gray-600 mt-1">{t('admin:inquiries.total', { count: totalInquiries })}</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('admin:inquiries.searchPlaceholder')}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">{t('admin:inquiries.allTypes')}</option>
          <option value="property">{t('admin:inquiries.propertyInquiry')}</option>
          <option value="agent">{t('admin:inquiries.agentInquiry')}</option>
          <option value="area_search">{t('admin:inquiries.areaSearch')}</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">{t('admin:inquiries.allStatus')}</option>
          <option value="new">{t('admin:inquiries.new')}</option>
          <option value="read">{t('admin:inquiries.read')}</option>
          <option value="replied">{t('admin:inquiries.replied')}</option>
          <option value="archived">{t('admin:inquiries.archived')}</option>
        </select>

        {selectedIds.length > 0 && (
          <div className="flex gap-2">
            <button
              onClick={() => handleBulkStatusUpdate('read')}
              className="px-3 py-2 bg-yellow-100 text-yellow-800 rounded-lg text-sm hover:bg-yellow-200"
            >
              {t('admin:inquiries.markRead')} ({selectedIds.length})
            </button>
            <button
              onClick={() => handleBulkStatusUpdate('archived')}
              className="px-3 py-2 bg-gray-100 text-gray-800 rounded-lg text-sm hover:bg-gray-200"
            >
              {t('admin:inquiries.archive')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default InquiryToolbar;
