import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface SettingsSection {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

/** The settings tabs, down the left on wide screens. */
const SettingsTabNav: React.FC<{ activeTab: string; setActiveTab: (id: string) => void }> = ({ activeTab, setActiveTab }) => {
  const { t } = useTranslation(['admin']);
  const sections: SettingsSection[] = [
    { id: 'general', title: t('admin:settings.generalTab'), description: t('admin:settings.generalDesc'), icon: <SoftIcon name="gear" className="w-7 h-7 flex-shrink-0" /> },
    { id: 'email', title: t('admin:settings.emailTab'), description: t('admin:settings.emailDesc'), icon: <SoftIcon name="envelope" className="w-7 h-7 flex-shrink-0" /> },
    { id: 'security', title: t('admin:settings.securityTab'), description: t('admin:settings.securityDesc'), icon: <SoftIcon name="shield" className="w-7 h-7 flex-shrink-0" /> },
    { id: 'notifications', title: t('admin:settings.notificationsTab'), description: t('admin:settings.notificationsDesc'), icon: <SoftIcon name="bell" className="w-7 h-7 flex-shrink-0" /> },
    { id: 'pricing', title: t('admin:settings.pricingTab'), description: t('admin:settings.pricingDesc'), icon: <SoftIcon name="cash" className="w-7 h-7 flex-shrink-0" /> },
  ];

  return (
    <div className="md:w-64 bg-gray-50 border-b md:border-b-0 md:border-r border-gray-200">
      <nav className="p-4 space-y-1">
        {sections.map(section => (
          <button
            key={section.id}
            onClick={() => setActiveTab(section.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
              activeTab === section.id
                ? 'bg-blue-600 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            {section.icon}
            <div>
              <div className="font-medium">{section.title}</div>
              <div className={`text-xs ${activeTab === section.id ? 'text-blue-100' : 'text-gray-500'}`}>
                {section.description}
              </div>
            </div>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default SettingsTabNav;
