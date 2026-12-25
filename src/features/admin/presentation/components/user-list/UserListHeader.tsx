import React from 'react';
import { useTranslation } from 'react-i18next';
import { MagnifyingGlassIcon, ArrowPathIcon } from '@/src/shared/icons';
import type { useUserManager } from '../../hooks/useUserManager';

/** The title and count, the live/syncing state with refresh, and the search and filters. */
const UserListHeader: React.FC<Pick<ReturnType<typeof useUserManager>, 'totalUsers' | 'isRefetching' | 'refetch' | 'searchQuery' | 'setSearchQuery' | 'filterRole' | 'setFilterRole' | 'filterVerification' | 'setFilterVerification' | 'filterSubscription' | 'setFilterSubscription'>> = ({ totalUsers, isRefetching, refetch, searchQuery, setSearchQuery, filterRole, setFilterRole, filterVerification, setFilterVerification, filterSubscription, setFilterSubscription }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="border-b border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{t('admin:users.title')}</h2>
          <p className="text-sm text-gray-600 mt-1">{t('admin:dashboard.totalUsers')}: {totalUsers}</p>
        </div>
        {/* Sync Status & Refresh */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm">
            <span className={`w-2 h-2 rounded-full ${isRefetching ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`}></span>
            <span className="text-gray-600">{isRefetching ? 'Syncing...' : t('admin:ui.userManager.live', 'Live')}</span>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg disabled:opacity-50"
            title={t('admin:ui.userManager.refreshUsers', 'Refresh users')}
          >
            <ArrowPathIcon className={`w-5 h-5 ${isRefetching ? 'animate-spin' : ''}`} />
          </button>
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
            placeholder={t('admin:filters.search')}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">{t('admin:ui.userManager.allRoles', 'All Roles')}</option>
          <option value="buyer">{t('admin:users.roles.buyer')}</option>
          <option value="private_seller">{t('admin:users.roles.seller')}</option>
          <option value="agent">{t('admin:users.roles.agent')}</option>
          <option value="admin">{t('admin:users.roles.admin')}</option>
          <option value="super_admin">{t('admin:users.roles.superAdmin', 'Super admin')}</option>
        </select>

        <select
          value={filterVerification}
          onChange={(e) => setFilterVerification(e.target.value as typeof filterVerification)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">{t('admin:ui.userManager.allVerification', 'All Verification')}</option>
          <option value="verified">{t('admin:ui.userManager.emailVerified', 'Email Verified')}</option>
          <option value="unverified">{t('admin:ui.userManager.emailNotVerified', 'Email Not Verified')}</option>
        </select>

        <select
          value={filterSubscription}
          onChange={(e) => setFilterSubscription(e.target.value as typeof filterSubscription)}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">{t('admin:ui.userManager.allSubscription', 'All Subscription')}</option>
          <option value="subscribed">{t('admin:ui.userManager.subscribed', 'Subscribed')}</option>
          <option value="free">{t('admin:ui.userManager.free', 'Free')}</option>
        </select>
      </div>
    </div>
  );
};

export default UserListHeader;
