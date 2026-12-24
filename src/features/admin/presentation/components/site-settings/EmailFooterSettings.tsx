import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { EmailFooterLink } from '../../hooks/useSiteSettingsData';
import { SettingsField } from './SettingsFields';
import { useSiteSettingsFormContext } from './SiteSettingsFormContext';

/** The email footer: its text and its links (add, edit, remove). */
const EmailFooterSettings: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { form, updateFooterLink, addFooterLink, removeFooterLink } = useSiteSettingsFormContext();
  const links = form.emailFooterLinks || [];
  return (
    <div className="bg-gray-50 rounded-xl border border-gray-200 p-5 space-y-5">
      <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
        <SoftIcon name="link" className="w-5 h-5 flex-shrink-0" />
        {t('admin:ui.siteSettingsManager.footer', 'Footer')}
      </h3>

      <SettingsField label={t('admin:siteSettings.email.emailFooterText')} field="emailFooterText" placeholder="All rights reserved." />

      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-medium text-gray-700">{t('admin:siteSettings.email.footerLinks')}</label>
          <button
            onClick={addFooterLink}
            className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('admin:siteSettings.email.addLink')}
          </button>
        </div>
        <div className="space-y-2">
          {links.map((link: EmailFooterLink, idx: number) => (
            <div key={idx} className="flex items-center gap-2 bg-white rounded-lg border border-gray-200 p-2">
              <input
                type="text"
                value={link.label}
                onChange={e => updateFooterLink(idx, 'label', e.target.value)}
                placeholder={t('admin:siteSettings.email.labelPlaceholder')}
                className="w-36 px-3 py-2 border border-gray-200 rounded-md text-sm bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="url"
                value={link.url}
                onChange={e => updateFooterLink(idx, 'url', e.target.value)}
                placeholder="https://..."
                className="flex-1 px-3 py-2 border border-gray-200 rounded-md text-sm bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={() => removeFooterLink(idx)}
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
                title={t('admin:siteSettings.email.remove')}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          ))}
          {links.length === 0 && (
            <p className="text-sm text-gray-400 italic py-2">{t('admin:siteSettings.email.noLinks')}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailFooterSettings;
