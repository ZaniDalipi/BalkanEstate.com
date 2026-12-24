import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { HowItWorksTab } from '@/src/shared/types/models';

/** The six tabs; each opens its own address. */
const TabNav: React.FC<{ activeTab: HowItWorksTab }> = ({ activeTab }) => {
  const { t } = useTranslation(['howItWorks']);
  const handleTabChange = (tabId: HowItWorksTab) => navigate(paths.howItWorks(tabId));
  const tabs = [
    { id: 'getting-started' as HowItWorksTab, label: t('howItWorks:tabs.gettingStarted'), icon: 'star' as SoftIconName, color: 'cyan' },
    { id: 'premium-features' as HowItWorksTab, label: t('howItWorks:tabs.premiumFeatures'), icon: 'star' as SoftIconName, color: 'amber' },
    { id: 'agencies' as HowItWorksTab, label: t('howItWorks:tabs.forAgencies'), icon: 'building' as SoftIconName, color: 'orange' },
    { id: 'agents' as HowItWorksTab, label: t('howItWorks:tabs.forAgents'), icon: 'users' as SoftIconName, color: 'purple' },
    { id: 'buyers' as HowItWorksTab, label: t('howItWorks:tabs.forBuyers'), icon: 'search' as SoftIconName, color: 'blue' },
    { id: 'sellers' as HowItWorksTab, label: t('howItWorks:tabs.forSellers'), icon: 'home' as SoftIconName, color: 'green' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 -mt-8 relative z-10">
      <div className="bg-white rounded-2xl shadow-lg p-2 flex flex-wrap gap-2 justify-center">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${
                isActive
                  ? `bg-${tab.color}-500 text-white shadow-md`
                  : `text-neutral-600 hover:bg-neutral-100`
              }`}
              style={isActive ? { backgroundColor: tab.color === 'cyan' ? '#06b6d4' : tab.color === 'orange' ? '#f97316' : tab.color === 'purple' ? '#a855f7' : tab.color === 'blue' ? '#3b82f6' : '#22c55e' } : {}}
            >
              <SoftIcon name={tab.icon} className="w-6 h-6" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TabNav;
