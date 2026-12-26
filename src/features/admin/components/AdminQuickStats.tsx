import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { AdminStats } from '../hooks/useAdminStats';

interface Props {
  stats?: AdminStats['overview'];
  /** Set when they could not be loaded: they are not zero then, but unknown. */
  onRetry?: () => void;
}

/** The totals at the top of the admin pages. */
const AdminQuickStats: React.FC<Props> = ({ stats, onRetry }) => {
  const { t } = useTranslation(['admin', 'common']);
  if (!stats && onRetry) {
    return (
      <p role="alert" className="flex items-center gap-2 text-sm text-red-700">
        {t('admin:header.statsFailed', 'The totals could not be loaded.')}
        <button type="button" onClick={onRetry} className="min-h-[44px] font-semibold underline">{t('common:tryAgain', 'Try Again')}</button>
      </p>
    );
  }
  const totals: { label: string; value?: number; icon: SoftIconName; alert?: boolean }[] = [
    { label: t('admin:sidebar.users', 'Users'), value: stats?.totalUsers, icon: 'users' },
    { label: t('admin:sidebar.properties', 'Properties'), value: stats?.totalProperties, icon: 'home' },
    { label: t('admin:sidebar.agencies', 'Agencies'), value: stats?.totalAgencies, icon: 'building' },
    // Red while there are some that nobody has looked at
    { label: t('admin:sidebar.inquiries', 'Inquiries'), value: stats?.totalInquiries, icon: 'envelope', alert: (stats?.newInquiries ?? 0) > 0 },
  ];
  return (
    <dl aria-busy={!stats} className="flex items-center gap-4 2xl:gap-6">
      {totals.map(({ label, value, icon, alert }) => (
        <div key={label} className="flex items-center gap-1.5 whitespace-nowrap text-sm lg:gap-2">
          <SoftIcon name={icon} className="h-5 w-5 flex-shrink-0" />
          <dt className="sr-only text-gray-500 2xl:not-sr-only">{label}:</dt>
          <dd title={label} className={`font-semibold ${alert ? 'text-red-600' : 'text-gray-900'}`}>
            {stats ? (value ?? 0).toLocaleString() : <span className="inline-block h-4 w-8 animate-shimmer rounded bg-gray-200 align-middle" />}
          </dd>
        </div>
      ))}
    </dl>
  );
};

export default AdminQuickStats;
