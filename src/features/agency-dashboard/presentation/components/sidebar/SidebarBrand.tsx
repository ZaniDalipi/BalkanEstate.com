import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';

/** The dashboard's name (only the icon when collapsed) and, on phones, close. */
const SidebarBrand: React.FC<{ collapsed: boolean; onMobileClose: () => void }> = ({ collapsed, onMobileClose }) => {
  const { t } = useTranslation(['agencyDashboard']);
  return (
    <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
      {collapsed ? (
        <div className="w-8 h-8 mx-auto bg-white/95 rounded-lg flex items-center justify-center">
          <SoftIcon name="building" className="w-6 h-6" />
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-white/95 rounded-lg flex items-center justify-center">
            <SoftIcon name="building" className="w-6 h-6" />
          </div>
          <span className="font-bold text-white text-sm">{t('agencyDashboard:sidebar.title', 'Agency Dashboard')}</span>
        </div>
      )}
      <button
        onClick={onMobileClose}
        className="lg:hidden p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg"
        aria-label={t('agencyDashboard:sidebar.closeSidebar', 'Close sidebar')}
      >
        <XMarkIcon className="w-5 h-5" />
      </button>
    </div>
  );
};

export default SidebarBrand;
