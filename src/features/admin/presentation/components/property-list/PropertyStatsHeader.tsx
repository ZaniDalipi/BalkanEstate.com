import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowPathIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { usePropertyManager } from '../../hooks/usePropertyManager';

/** The list's title, refresh button and the four counts. */
const PropertyStatsHeader: React.FC<Pick<ReturnType<typeof usePropertyManager>, 'totalProperties' | 'stats' | 'fetchProperties'>> = ({ totalProperties, stats, fetchProperties }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{t('admin:properties.title', 'Property Manager')}</h2>
          <p className="text-sm text-gray-500 mt-1">{t('admin:ui.propertyManager.manageAllPropertyListingsOn', 'Manage all property listings on the platform')}</p>
        </div>
        <button
          onClick={fetchProperties}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <ArrowPathIcon className="w-4 h-4" />
          {t('admin:ui.propertyManager.refresh', 'Refresh')}
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <SoftIcon name="houses" className="w-9 h-9 flex-shrink-0" />
            <div>
              <div className="text-2xl font-bold text-gray-900">{totalProperties}</div>
              <div className="text-xs text-gray-500">{t('admin:ui.propertyManager.totalProperties', 'Total Properties')}</div>
            </div>
          </div>
        </div>
        <div className="bg-green-50 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <SoftIcon name="home" className="w-9 h-9 flex-shrink-0" />
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.active}</div>
              <div className="text-xs text-gray-500">{t('admin:ui.propertyManager.active', 'Active')}</div>
            </div>
          </div>
        </div>
        <div className="bg-yellow-50 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <SoftIcon name="clock" className="w-9 h-9 flex-shrink-0" />
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.pending}</div>
              <div className="text-xs text-gray-500">{t('admin:ui.propertyManager.pending', 'Pending')}</div>
            </div>
          </div>
        </div>
        <div className="bg-purple-50 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.promoted}</div>
              <div className="text-xs text-gray-500">{t('admin:ui.propertyManager.promoted', 'Promoted')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyStatsHeader;
