import React from 'react';
import { useTranslation } from 'react-i18next';
import { SettingsField, SettingsSocialField, SettingsTextarea } from './SettingsFields';
import { SettingsTabHeading } from './SettingsTabHeading';
import { useSiteSettingsFormContext } from './SiteSettingsFormContext';

/** Contact: the addresses and phone the site and its emails show. */
export const ContactTab: React.FC = () => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="p-6 space-y-6">
      <SettingsTabHeading section="contact" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SettingsField label={t('admin:siteSettings.contact.supportEmail')} field="supportEmail" placeholder="support@example.com" type="email" />
        <SettingsField label={t('admin:siteSettings.contact.noReplyEmail')} field="noReplyEmail" placeholder="noreply@example.com" type="email" />
        <SettingsField label={t('admin:siteSettings.contact.alertsEmail')} field="alertsEmail" placeholder="alerts@example.com" type="email" />
        <SettingsField label={t('admin:siteSettings.contact.inquiriesEmail')} field="inquiriesEmail" placeholder="inquiries@example.com" type="email" />
        <SettingsField label={t('admin:siteSettings.contact.contactPhone')} field="contactPhone" placeholder="+1 234 567 890" type="tel" />
      </div>
    </div>
  );
};

/** URLs: where the site and its API live. */
export const UrlsTab: React.FC = () => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="p-6 space-y-6">
      <SettingsTabHeading section="urls" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SettingsField label={t('admin:siteSettings.urls.frontendUrl')} field="frontendUrl" placeholder="https://balkanestateai.com" />
        <SettingsField label={t('admin:siteSettings.urls.backendUrl')} field="backendUrl" placeholder="https://api.balkanestateai.com" />
      </div>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-700">
          {t('admin:siteSettings.urls.urlsNote')}
        </p>
      </div>
    </div>
  );
};

/** Social media: the profile links. */
export const SocialTab: React.FC = () => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="p-6 space-y-6">
      <SettingsTabHeading section="social" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SettingsSocialField label={t('admin:siteSettings.social.facebook')} field="facebook" placeholder="https://facebook.com/..." />
        <SettingsSocialField label={t('admin:siteSettings.social.instagram')} field="instagram" placeholder="https://instagram.com/..." />
        <SettingsSocialField label={t('admin:siteSettings.social.twitter')} field="twitter" placeholder="https://twitter.com/..." />
        <SettingsSocialField label={t('admin:siteSettings.social.linkedin')} field="linkedin" placeholder="https://linkedin.com/..." />
        <SettingsSocialField label={t('admin:siteSettings.social.youtube')} field="youtube" placeholder="https://youtube.com/..." />
      </div>
    </div>
  );
};

/** SEO: the site title and description, with a search-result preview. */
export const SeoTab: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { form } = useSiteSettingsFormContext();
  return (
    <div className="p-6 space-y-6">
      <SettingsTabHeading section="seo" />
      <SettingsField
        label={t('admin:siteSettings.seo.siteTitle')}
        field="siteTitle"
        placeholder="BalkanEstateAI - Find Your Dream Property"
        description={t('admin:siteSettings.seo.siteTitleDesc')}
      />
      <SettingsTextarea
        label={t('admin:siteSettings.seo.siteDescription')}
        field="siteDescription"
        rows={3}
        description={t('admin:siteSettings.seo.siteDescriptionDesc')}
      />

      {/* SEO Preview */}
      {(form.siteTitle || form.siteDescription) && (
        <div>
          <h3 className="text-sm font-semibold text-gray-800 mb-3">{t('admin:siteSettings.seo.previewTitle')}</h3>
          <div className="border border-gray-200 rounded-lg p-4 bg-white max-w-xl">
            <p className="text-blue-700 text-lg font-medium leading-tight truncate">
              {form.siteTitle || t('admin:ui.siteSettingsManager.pageTitle', 'Page Title')}
            </p>
            <p className="text-green-700 text-sm mt-1 truncate">
              {form.frontendUrl || 'https://balkanestateai.com'}
            </p>
            <p className="text-gray-600 text-sm mt-1 line-clamp-2">
              {form.siteDescription || t('admin:ui.siteSettingsManager.pageDescriptionWillAppearHere', 'Page description will appear here...')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
