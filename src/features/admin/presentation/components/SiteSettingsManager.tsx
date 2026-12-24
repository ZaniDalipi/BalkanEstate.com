import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSiteSettingsForm } from '../hooks/useSiteSettingsForm';
import { SiteSettingsFormContext } from './site-settings/SiteSettingsFormContext';
import SiteSettingsHeader from './site-settings/SiteSettingsHeader';
import SiteSettingsTabNav, { type SiteSettingsTabId } from './site-settings/SiteSettingsTabNav';
import BrandingTab from './site-settings/BrandingTab';
import EmailBrandingTab from './site-settings/EmailBrandingTab';
import { ContactTab, SeoTab, SocialTab, UrlsTab } from './site-settings/SimpleSettingsTabs';
import EmailVariablesInfo from './site-settings/EmailVariablesInfo';

const TAB_CONTENT: Record<SiteSettingsTabId, React.FC> = {
  branding: BrandingTab,
  contact: ContactTab,
  urls: UrlsTab,
  social: SocialTab,
  email: EmailBrandingTab,
  seo: SeoTab,
};

/** Admin › Site settings: branding, contact, URLs, social links, email branding and SEO. */
const SiteSettingsManager: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const form = useSiteSettingsForm();
  const [activeTab, setActiveTab] = useState<SiteSettingsTabId>('branding');

  if (form.isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (form.error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        {t('admin:siteSettings.loadFailed')}
      </div>
    );
  }

  const TabContent = TAB_CONTENT[activeTab];
  return (
    <SiteSettingsFormContext.Provider value={form}>
      <div className="space-y-6">
        <SiteSettingsHeader />
        <SiteSettingsTabNav active={activeTab} onChange={setActiveTab} />
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <TabContent />
        </div>
        <EmailVariablesInfo />
      </div>
    </SiteSettingsFormContext.Provider>
  );
};

export default SiteSettingsManager;
