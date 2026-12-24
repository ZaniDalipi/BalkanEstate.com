import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

export type SiteSettingsTabId = 'branding' | 'contact' | 'urls' | 'social' | 'email' | 'seo';

const TABS: { id: SiteSettingsTabId; icon: SoftIconName }[] = [
  { id: 'branding', icon: 'star' },
  { id: 'contact', icon: 'phone' },
  { id: 'urls', icon: 'link' },
  { id: 'social', icon: 'share' },
  { id: 'email', icon: 'envelope' },
  { id: 'seo', icon: 'search' },
];

/** The settings tabs. */
const SiteSettingsTabNav: React.FC<{ active: SiteSettingsTabId; onChange: (tab: SiteSettingsTabId) => void }> = ({
  active, onChange,
}) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="border-b border-gray-200">
      <nav className="flex gap-1 overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-2 pb-3 px-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              active === tab.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <SoftIcon name={tab.icon} className="w-5 h-5 flex-shrink-0" />
            {t(`admin:siteSettings.tabs.${tab.id}`)}
          </button>
        ))}
      </nav>
    </div>
  );
};

export default SiteSettingsTabNav;
