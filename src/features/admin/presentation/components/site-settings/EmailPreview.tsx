import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EMAIL_PREVIEW_DEFAULTS, type EmailPreviewTheme } from '../../../domain/siteSettingsFields';
import type { EmailBrandColors, EmailFooterLink } from '../../hooks/useSiteSettingsData';
import { useSiteSettingsFormContext } from './SiteSettingsFormContext';
import { ThemeToggle } from './ThemeToggle';

/** A live preview of an email with the current brand settings, light or dark. */
const EmailPreview: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { form } = useSiteSettingsFormContext();
  const [theme, setTheme] = useState<EmailPreviewTheme>('light');
  const colors = (theme === 'light' ? form.emailBrandColors : form.emailBrandColorsDark) as EmailBrandColors | undefined;
  const defaults = EMAIL_PREVIEW_DEFAULTS[theme];
  const color = (key: keyof EmailBrandColors) => colors?.[key] || defaults[key];
  const companyName = form.companyName || t('admin:ui.siteSettingsManager.balkanestateai', 'BalkanEstateAI');
  const links = form.emailFooterLinks || [];

  return (
    <div className="sticky top-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-800">{t('admin:ui.siteSettingsManager.livePreview', 'Live Preview')}</h3>
        <ThemeToggle value={theme} onChange={setTheme} size="sm" />
      </div>
      <div className="rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="p-0" style={{ backgroundColor: color('background') }}>
          {/* Header */}
          <div className="px-6 py-5 text-center" style={{ backgroundColor: color('primary') }}>
            {form.emailLogoUrl ? (
              <img
                src={form.emailLogoUrl}
                alt={t('admin:ui.siteSettingsManager.logo', 'Logo')}
                className="h-8 mx-auto object-contain"
                onError={e => (e.currentTarget.style.display = 'none')}
              />
            ) : (
              <span className="text-white font-bold text-lg">{companyName}</span>
            )}
          </div>

          {/* Body */}
          <div className="px-6 py-6">
            <h4 className="text-base font-semibold mb-2" style={{ color: color('text') }}>
              {t('admin:ui.siteSettingsManager.welcomeTo', 'Welcome to')} {companyName}!
            </h4>
            <p className="text-sm leading-relaxed mb-4" style={{ color: color('textMuted') }}>
              {t('admin:ui.siteSettingsManager.thisIsAPreviewOf', 'This is a preview of how your emails will look with the current brand settings.')}
            </p>
            <div className="text-center">
              <span
                className="inline-block px-5 py-2 rounded-lg text-white text-sm font-medium"
                style={{ backgroundColor: color('accent') }}
              >
                {t('admin:ui.siteSettingsManager.actionButton', 'Action Button')}
              </span>
            </div>
          </div>

          {/* Footer */}
          <div
            className="px-6 py-4 text-center border-t"
            style={{ backgroundColor: color('backgroundAlt'), borderColor: color('background') }}
          >
            {links.length > 0 && (
              <div className="flex items-center justify-center gap-3 mb-2 flex-wrap">
                {links.map((link: EmailFooterLink, idx: number) => (
                  <span key={idx} className="text-xs font-medium underline" style={{ color: color('primary') }}>
                    {link.label || t('admin:ui.siteSettingsManager.link', 'Link')}
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs" style={{ color: color('textMuted') }}>
              {form.emailFooterText || t('admin:ui.siteSettingsManager.allRightsReserved', 'All rights reserved.')}
            </p>
          </div>
        </div>
      </div>
      <p className="text-xs text-gray-400 mt-2 text-center">{t('admin:ui.siteSettingsManager.updatesInRealTimeAs', 'Updates in real-time as you change settings')}</p>
    </div>
  );
};

export default EmailPreview;
