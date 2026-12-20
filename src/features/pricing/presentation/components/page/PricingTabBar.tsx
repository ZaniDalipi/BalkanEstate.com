import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SoftIconName } from '@/src/shared/illustrations';
import type { PricingTab } from '../../../domain/pricingTypes';
import type { PricingT } from '../shared/pricingT';

const tabsOf = (t: PricingT): { value: PricingTab; label: string; icon: SoftIconName }[] => [
  { value: 'seller', label: t('pricing:tabs.forSellers', 'For Sellers'), icon: 'tag' },
  { value: 'buyer', label: t('pricing:tabs.forBuyers', 'For Buyers'), icon: 'search' },
  { value: 'listing', label: t('pricing:tabs.listingHighlight', 'Highlight'), icon: 'star' },
  { value: 'agency', label: t('pricing:tabs.agencyFeature', 'Agency'), icon: 'building' },
];

/** The tab switcher: one pill row on desktop, a 2×2 grid on phones. */
const PricingTabBar: React.FC<{ t: PricingT; activeTab: PricingTab; onChange: (tab: PricingTab) => void }> = ({ t, activeTab, onChange }) => {
  const tabs = tabsOf(t);
  return (
  <div id="plans-section" className="flex justify-center mb-10 sm:mb-14">
    {/* Desktop: Single row with all tabs */}
    <div className="hidden sm:inline-flex bg-gray-100 p-1.5 rounded-full shadow-lg">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onChange(tab.value)}
          className={`flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold transition-all duration-200 ${
            activeTab === tab.value
              ? 'bg-white text-gray-900 shadow-md'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <SoftIcon name={tab.icon} className="w-5 h-5" />
          <span>{tab.label}</span>
        </button>
      ))}
    </div>

    {/* Mobile: Stacked 2x2 grid for better touch targets */}
    <div className="sm:hidden w-full max-w-sm">
      <div className="bg-gray-100 p-1.5 rounded-2xl shadow-lg">
        <div className="grid grid-cols-2 gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => onChange(tab.value)}
              className={`py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-200 ${
                activeTab === tab.value
                  ? 'bg-white text-gray-900 shadow-md'
                  : 'text-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  </div>
  );
};

export default PricingTabBar;
