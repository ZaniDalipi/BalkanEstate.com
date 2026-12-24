import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowTopRightOnSquareIcon, ChevronLeftIcon, ChevronRightIcon } from '@/src/shared/icons';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SoftIcon } from '@/src/shared/illustrations';

interface SidebarLinksProps {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  onBrowseProperties?: () => void;
  onBackToAgency?: () => void;
}

interface LinkProps {
  collapsed: boolean;
  label: string;
  icon: React.ReactNode;
  tone: string;
  onClick: () => void;
}

const SidebarLink: React.FC<LinkProps> = ({ collapsed, label, icon, tone, onClick }) => (
  <button
    onClick={onClick}
    title={collapsed ? label : undefined}
    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg ${tone} transition-colors ${collapsed ? 'justify-center' : ''}`}
  >
    {icon}
    {!collapsed && <span className="text-sm font-medium">{label}</span>}
  </button>
);

/** Residences, browse properties, the public agency page, and (wide screens) collapse. */
const SidebarLinks: React.FC<SidebarLinksProps> = ({ collapsed, onCollapsedChange, onBrowseProperties, onBackToAgency }) => {
  const { t } = useTranslation(['agencyDashboard']);
  return (
    <div className="border-t border-gray-800 p-3 space-y-1">
      <SidebarLink
        collapsed={collapsed}
        label={t('agencyDashboard:sidebar.residences', 'Developments & residences')}
        icon={<SoftIcon name="building" className="w-6 h-6" />}
        tone="text-indigo-300 hover:bg-indigo-900/30 hover:text-indigo-200"
        onClick={() => navigate(paths.developmentsDashboard())}
      />
      {onBrowseProperties && (
        <SidebarLink
          collapsed={collapsed}
          label={t('agencyDashboard:sidebar.browseProperties', 'Browse Properties')}
          icon={<SoftIcon name="search" className="w-6 h-6" />}
          tone="text-emerald-400 hover:bg-emerald-900/30 hover:text-emerald-300"
          onClick={onBrowseProperties}
        />
      )}
      {onBackToAgency && (
        <SidebarLink
          collapsed={collapsed}
          label={t('agencyDashboard:sidebar.viewAgencyPage', 'View Agency Page')}
          icon={<ArrowTopRightOnSquareIcon className="w-5 h-5" />}
          tone="text-gray-400 hover:bg-gray-800 hover:text-white"
          onClick={onBackToAgency}
        />
      )}
      <div className="hidden lg:block">
        <button
          onClick={() => onCollapsedChange(!collapsed)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          aria-label={collapsed ? t('agencyDashboard:sidebar.expandSidebar', 'Expand sidebar') : t('agencyDashboard:sidebar.collapseSidebar', 'Collapse sidebar')}
        >
          {collapsed ? (
            <ChevronRightIcon className="w-5 h-5" />
          ) : (
            <>
              <ChevronLeftIcon className="w-5 h-5" />
              <span className="text-sm">{t('agencyDashboard:sidebar.collapse', 'Collapse')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default SidebarLinks;
