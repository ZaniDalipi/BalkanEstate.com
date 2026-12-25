import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon, ChevronRightIcon } from '@/src/shared/icons';

/** The desktop button that narrows or widens the sidebar. */
const SidebarCollapseToggle: React.FC<{ collapsed: boolean; onCollapsedChange: (collapsed: boolean) => void }> = ({ collapsed, onCollapsedChange }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="hidden lg:block border-t border-gray-800 p-3">
      <button
        onClick={() => onCollapsedChange(!collapsed)}
        className="w-full flex items-center justify-center gap-2 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
      >
        {collapsed ? (
          <ChevronRightIcon className="w-5 h-5" />
        ) : (
          <>
            <ChevronLeftIcon className="w-5 h-5" />
            <span className="text-sm">{t('admin:ui.adminSidebar.collapse', 'Collapse')}</span>
          </>
        )}
      </button>
    </div>
  );
};

export default SidebarCollapseToggle;
