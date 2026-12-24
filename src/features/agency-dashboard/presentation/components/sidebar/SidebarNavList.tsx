import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDownIcon } from '@/src/shared/icons';
import type { AgencyDashboardSection } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import type { NavGroup } from './dashboardNav';

interface SidebarNavListProps {
  groups: NavGroup[];
  activeSection: AgencyDashboardSection;
  onSectionChange: (section: AgencyDashboardSection) => void;
  collapsed: boolean;
  expandedGroups: string[];
  onToggleGroup: (groupId: string) => void;
}

/** The sections by group; collapsed, only the icons (named by their title). */
const SidebarNavList: React.FC<SidebarNavListProps> = ({ groups, activeSection, onSectionChange, collapsed, expandedGroups, onToggleGroup }) => {
  const { t } = useTranslation(['agencyDashboard']);
  return (
    <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label={t('agencyDashboard:sidebar.navLabel', 'Dashboard navigation')}>
      {groups.map((group) => (
        <div key={group.id} className="mb-2">
          {!collapsed && (
            <button
              onClick={() => onToggleGroup(group.id)}
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider hover:text-gray-300"
            >
              {group.label}
              <ChevronDownIcon className={`w-4 h-4 transition-transform ${expandedGroups.includes(group.id) ? 'rotate-180' : ''}`} />
            </button>
          )}

          {(collapsed || expandedGroups.includes(group.id)) && (
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSectionChange(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${
                      active ? 'bg-indigo-600 text-white shadow-lg ' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    } ${collapsed ? 'justify-center' : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    <span className={active ? 'text-white' : 'text-gray-400'}>
                      <SoftIcon name={item.icon} className="w-6 h-6" />
                    </span>
                    {!collapsed && (
                      <>
                        <span className="flex-1 text-left text-sm">{item.label}</span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${item.badgeColor || 'bg-gray-600'} text-white`}>
                            {item.badge > 99 ? '99+' : item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </nav>
  );
};

export default SidebarNavList;
