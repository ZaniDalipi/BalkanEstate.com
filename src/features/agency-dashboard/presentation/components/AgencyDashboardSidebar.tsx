import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AgencyDashboardSection } from '@/src/shared/types/models';
import type { OverviewData } from '../../domain/dashboardTypes';
import { dashboardNavGroups, NAV_GROUP_IDS } from './sidebar/dashboardNav';
import SidebarBrand from './sidebar/SidebarBrand';
import SidebarNavList from './sidebar/SidebarNavList';
import SidebarLinks from './sidebar/SidebarLinks';

interface AgencyDashboardSidebarProps {
  activeSection: AgencyDashboardSection;
  onSectionChange: (section: AgencyDashboardSection) => void;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  overview: OverviewData | null;
  pendingJoinRequests?: number;
  onBrowseProperties?: () => void;
  onBackToAgency?: () => void;
}

/** The dashboard's sidebar: fixed (collapsible) on wide screens, sliding in on phones. */
const AgencyDashboardSidebar: React.FC<AgencyDashboardSidebarProps> = ({
  activeSection, onSectionChange, collapsed, onCollapsedChange, mobileOpen, onMobileClose,
  overview, pendingJoinRequests = 0, onBrowseProperties, onBackToAgency,
}) => {
  const { t } = useTranslation(['agencyDashboard']);
  // One open/closed state for both sidebars (as before the split).
  const [expandedGroups, setExpandedGroups] = useState<string[]>(NAV_GROUP_IDS);
  const toggleGroup = (groupId: string) =>
    setExpandedGroups(prev => (prev.includes(groupId) ? prev.filter(id => id !== groupId) : [...prev, groupId]));

  const content = (
    <>
      <SidebarBrand collapsed={collapsed} onMobileClose={onMobileClose} />
      <SidebarNavList
        groups={dashboardNavGroups(t, overview, pendingJoinRequests)}
        activeSection={activeSection}
        onSectionChange={onSectionChange}
        collapsed={collapsed}
        expandedGroups={expandedGroups}
        onToggleGroup={toggleGroup}
      />
      <SidebarLinks
        collapsed={collapsed}
        onCollapsedChange={onCollapsedChange}
        onBrowseProperties={onBrowseProperties}
        onBackToAgency={onBackToAgency}
      />
    </>
  );

  return (
    <>
      <aside className={`hidden lg:flex flex-col fixed left-0 top-0 h-full bg-gray-900 transition-all duration-300 z-50 ${collapsed ? 'w-20' : 'w-72'}`}>
        {content}
      </aside>
      <aside
        className={`lg:hidden flex flex-col fixed left-0 top-0 h-full w-72 bg-gray-900 z-50 transform transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {content}
      </aside>
    </>
  );
};

export default AgencyDashboardSidebar;
