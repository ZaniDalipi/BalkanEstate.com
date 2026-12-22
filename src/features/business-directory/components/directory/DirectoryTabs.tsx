import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import type { BusinessDirectoryTab } from '@/src/app/router/paths';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

export type DirectoryTab = 'all' | BusinessDirectoryTab;

interface DirectoryTabsProps {
  activeTab: DirectoryTab;
  signedIn: boolean;
  onTab: (tab: DirectoryTab) => void;
}

const DirectoryTabs: React.FC<DirectoryTabsProps> = ({ activeTab, signedIn, onTab }) => {
  const { t } = useTranslation('businessDirectory');
  const tabs: { key: DirectoryTab; label: string; icon: SoftIconName | null }[] = [
    { key: 'all', label: t('tabs.all'), icon: null },
    { key: 'businesses', label: t('tabs.businesses'), icon: 'store' },
    { key: 'individuals', label: t('tabs.individuals'), icon: 'user' },
    ...(signedIn ? [{ key: 'mine' as const, label: t('tabs.mine', 'My Businesses'), icon: 'users' as const }] : []),
  ];

  return (
    <div className="overflow-x-auto scrollbar-hide -mx-4 px-4 -mt-2 pt-2 -mb-6 pb-6 sm:mx-0 sm:px-0">
      <div className="bg-white border border-neutral-200 flex min-w-max items-center gap-1 rounded-full p-1">
        {tabs.map((tab) => (
          <motion.button
            key={tab.key}
            type="button"
              aria-pressed={activeTab === tab.key}
            onClick={() => onTab(tab.key)}
            className={`relative flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold transition-colors duration-200 sm:px-4 sm:text-sm ${
              activeTab === tab.key
                ? 'text-white'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
            whileHover={activeTab !== tab.key ? { scale: 1.02 } : {}}
            whileTap={{ scale: 0.97 }}
          >
            {activeTab === tab.key && (
              <motion.div
                layoutId="activeTab"
                className="bg-primary absolute inset-0 rounded-full"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {tab.icon && <SoftIcon name={tab.icon} className="w-5 h-5" />}
              {tab.label}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
};

export default DirectoryTabs;
