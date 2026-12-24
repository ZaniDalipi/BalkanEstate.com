import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import LogoUpload from './LogoUpload';
import EmailBrandColors from './EmailBrandColors';
import EmailFooterSettings from './EmailFooterSettings';
import EmailPreview from './EmailPreview';
import { SettingsTabHeading } from './SettingsTabHeading';
import { useSiteSettingsFormContext } from './SiteSettingsFormContext';

/** Email branding: the email logo, brand colours and footer, beside a live preview. */
const EmailBrandingTab: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { form, updateField, handleEmailLogoUpload, isUploadingEmailLogo } = useSiteSettingsFormContext();
  return (
    <div className="p-6 space-y-8">
      <SettingsTabHeading section="email" />

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
        {/* Left Column: Settings */}
        <div className="xl:col-span-3 space-y-8">
          {/* Email Logo Upload */}
          <div className="bg-gray-50 rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <SoftIcon name="photo" className="w-5 h-5 flex-shrink-0" />
              {t('admin:siteSettings.email.emailLogo')}
            </h3>
            <LogoUpload
              currentUrl={form.emailLogoUrl || ''}
              onUpload={handleEmailLogoUpload}
              onUrlChange={url => updateField('emailLogoUrl', url)}
              isUploading={isUploadingEmailLogo}
              label=""
              previewBg="dark"
            />
          </div>

          <EmailBrandColors />
          <EmailFooterSettings />
        </div>

        {/* Right Column: Live Email Preview */}
        <div className="xl:col-span-2">
          <EmailPreview />
        </div>
      </div>
    </div>
  );
};

export default EmailBrandingTab;
