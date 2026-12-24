import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SystemSettingsData } from '../../../domain/systemSettings';

/** The email tab: sender and SMTP settings. */
const EmailSettingsTab: React.FC<{ settings: SystemSettingsData; handleInputChange: (key: string, value: string | number | boolean) => void }> = ({ settings, handleInputChange }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.smtpHost')}</label>
          <input
            type="text"
            value={settings.smtpHost}
            onChange={(e) => handleInputChange('smtpHost', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.smtpPort')}</label>
          <input
            type="text"
            value={settings.smtpPort}
            onChange={(e) => handleInputChange('smtpPort', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.fromName')}</label>
          <input
            type="text"
            value={settings.emailFromName}
            onChange={(e) => handleInputChange('emailFromName', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.fromAddress')}</label>
          <input
            type="email"
            value={settings.emailFromAddress}
            onChange={(e) => handleInputChange('emailFromAddress', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="smtpSecure"
          checked={settings.smtpSecure}
          onChange={(e) => handleInputChange('smtpSecure', e.target.checked)}
          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
        />
        <label htmlFor="smtpSecure" className="text-sm text-gray-700">{t('admin:settings.smtpTLS')}</label>
      </div>
      <div className="p-4 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>{t('admin:ui.systemSettings.note', 'Note:')}</strong> {t('admin:settings.emailCredentialsNote')}
        </p>
      </div>
    </div>
  );
};

export default EmailSettingsTab;
