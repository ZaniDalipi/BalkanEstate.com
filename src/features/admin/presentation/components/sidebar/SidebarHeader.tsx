import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';

/** The sidebar's logo, title and (on phones) close button. */
const SidebarHeader: React.FC<{ collapsed: boolean; onMobileClose: () => void }> = ({ collapsed, onMobileClose }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
      {!collapsed && (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">BE</span>
          </div>
          <span className="font-bold text-white">{t('admin:ui.adminSidebar.adminPanel', 'Admin Panel')}</span>
        </div>
      )}
      {collapsed && (
        <div className="w-8 h-8 mx-auto bg-primary rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-sm">BE</span>
        </div>
      )}

      {/* Mobile close button */}
      <button
        onClick={onMobileClose}
        className="lg:hidden p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg"
      >
        <XMarkIcon className="w-5 h-5" />
      </button>
    </div>
  );
};

export default SidebarHeader;
