import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AdminView } from '../../domain/adminView';
import { adminNavGroups, INITIALLY_OPEN_GROUPS, type SidebarStats } from './sidebar/adminNavGroups';
import SidebarHeader from './sidebar/SidebarHeader';
import SidebarNavGroup from './sidebar/SidebarNavGroup';
import SidebarCollapseToggle from './sidebar/SidebarCollapseToggle';

interface AdminSidebarProps {
  activeSection: AdminView;
  onSectionChange: (section: AdminView) => void;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  stats?: SidebarStats;
}

/** The admin's navigation: a fixed rail on desktop, a drawer on phones. */
const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeSection,
  onSectionChange,
  collapsed,
  onCollapsedChange,
  mobileOpen,
  onMobileClose,
  stats
}) => {
  const { t } = useTranslation(['admin']);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(INITIALLY_OPEN_GROUPS);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev =>
      prev.includes(groupId)
        ? prev.filter(id => id !== groupId)
        : [...prev, groupId]
    );
  };

  const navGroups = adminNavGroups(t, stats);

  const sidebarContent = (
    <>
      {/* Logo/Header */}
      <SidebarHeader collapsed={collapsed} onMobileClose={onMobileClose} />

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navGroups.map((group) => (
          <SidebarNavGroup
            key={group.id}
            group={group}
            collapsed={collapsed}
            expanded={expandedGroups.includes(group.id)}
            onToggle={() => toggleGroup(group.id)}
            activeSection={activeSection}
            onSectionChange={onSectionChange}
          />
        ))}
      </nav>

      {/* Collapse toggle - desktop only */}
      <SidebarCollapseToggle collapsed={collapsed} onCollapsedChange={onCollapsedChange} />
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed left-0 top-0 h-full bg-gray-900 transition-all duration-300 z-50 ${
          collapsed ? 'w-20' : 'w-72'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile sidebar */}
      <aside
        className={`lg:hidden flex flex-col fixed left-0 top-0 h-full w-72 bg-gray-900 z-50 transform transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};

export default AdminSidebar;
