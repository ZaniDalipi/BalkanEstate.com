import React from 'react';
import { useTranslation } from 'react-i18next';
import LogoUpload from './LogoUpload';
import { SettingsField } from './SettingsFields';
import { SettingsTabHeading } from './SettingsTabHeading';
import { useSiteSettingsFormContext } from './SiteSettingsFormContext';

/** Branding: the site logo, the company name (plain and formatted) and the favicon. */
const BrandingTab: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { form, updateField, handleLogoUpload, isUploadingLogo } = useSiteSettingsFormContext();
  return (
    <div className="p-6 space-y-8">
      <SettingsTabHeading section="branding" />

      {/* Logo Upload Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <LogoUpload
          currentUrl={form.logoUrl || ''}
          onUpload={handleLogoUpload}
          onUrlChange={url => updateField('logoUrl', url)}
          isUploading={isUploadingLogo}
          label={t('admin:siteSettings.branding.siteLogo')}
          previewBg="light"
        />

        <div className="space-y-6">
          <SettingsField
            label={t('admin:siteSettings.branding.companyName')}
            field="companyName"
            placeholder="BalkanEstateAI"
            description={t('admin:siteSettings.branding.companyNameDesc')}
          />
          <SettingsField
            label={t('admin:siteSettings.branding.companyNameFormatted')}
            field="companyNameFormatted"
            placeholder="BalkanEstate<sup>AI</sup>"
            description={t('admin:siteSettings.branding.companyNameFormattedDesc')}
          />
        </div>
      </div>

      <hr className="border-gray-200" />

      {/* Favicon */}
      <div className="max-w-md">
        <SettingsField
          label={t('admin:siteSettings.branding.faviconUrl')}
          field="faviconUrl"
          placeholder="/icons/favicon.png"
          description={t('admin:siteSettings.branding.faviconDesc')}
        />
        {form.faviconUrl && (
          <div className="mt-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded border border-gray-200 bg-white flex items-center justify-center overflow-hidden">
              <img
                src={form.faviconUrl}
                alt={t('admin:ui.siteSettingsManager.favicon', 'Favicon')}
                className="w-6 h-6 object-contain"
                onError={e => (e.currentTarget.style.display = 'none')}
              />
            </div>
            <span className="text-xs text-gray-500">{t('admin:siteSettings.branding.faviconPreview')}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default BrandingTab;
