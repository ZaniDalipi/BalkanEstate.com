import React from 'react';
import { ChevronDownIcon } from '@/src/shared/icons';
import type { AdminView } from '../../../domain/adminView';
import type { NavGroup } from './adminNavGroups';

/** One sidebar group: its header (when open) and its items. */
const SidebarNavGroup: React.FC<{
  group: NavGroup;
  collapsed: boolean;
  expanded: boolean;
  onToggle: () => void;
  activeSection: AdminView;
  onSectionChange: (section: AdminView) => void;
}> = ({ group, collapsed, expanded, onToggle, activeSection, onSectionChange }) => {
  return (
    <div className="mb-2">
      {/* Group header */}
      {!collapsed && (
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider hover:text-gray-300"
        >
          {group.label}
          <ChevronDownIcon
            className={`w-4 h-4 transition-transform ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </button>
      )}

      {/* Group items */}
      {(collapsed || expanded) && (
        <div className="space-y-1">
          {group.items.map((item) => (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${
                activeSection === item.id
                  ? 'bg-blue-600 text-white shadow-lg  '
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              } ${collapsed ? 'justify-center' : ''}`}
            >
              <span className={activeSection === item.id ? 'text-white' : 'text-gray-400'}>
                {item.icon}
              </span>
              {!collapsed && (
                <>
                  <span className="flex-1 text-left text-sm">{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                        item.badgeColor || 'bg-gray-600'
                      } text-white`}
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </>
              )}
              {collapsed && item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default SidebarNavGroup;
