import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SystemSettingsData } from '../../../domain/systemSettings';

/** The general tab: site name, contact addresses, currency, time zone and date format. */
const GeneralSettingsTab: React.FC<{ settings: SystemSettingsData; handleInputChange: (key: string, value: string | number | boolean) => void }> = ({ settings, handleInputChange }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.siteName')}</label>
          <input
            type="text"
            value={settings.siteName}
            onChange={(e) => handleInputChange('siteName', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.contactEmail')}</label>
          <input
            type="email"
            value={settings.contactEmail}
            onChange={(e) => handleInputChange('contactEmail', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.supportEmail')}</label>
          <input
            type="email"
            value={settings.supportEmail}
            onChange={(e) => handleInputChange('supportEmail', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.timezone')}</label>
          <select
            value={settings.timezone}
            onChange={(e) => handleInputChange('timezone', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="Europe/Belgrade">{t('admin:ui.systemSettings.europeBelgradeCet', 'Europe/Belgrade (CET)')}</option>
            <option value="Europe/London">{t('admin:ui.systemSettings.europeLondonGmt', 'Europe/London (GMT)')}</option>
            <option value="Europe/Paris">{t('admin:ui.systemSettings.europeParisCet', 'Europe/Paris (CET)')}</option>
            <option value="America/New_York">{t('admin:ui.systemSettings.americaNewYorkEst', 'America/New York (EST)')}</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.dateFormat')}</label>
          <select
            value={settings.dateFormat}
            onChange={(e) => handleInputChange('dateFormat', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="DD/MM/YYYY">{t('admin:ui.systemSettings.ddMmYyyy', 'DD/MM/YYYY')}</option>
            <option value="MM/DD/YYYY">{t('admin:ui.systemSettings.mmDdYyyy', 'MM/DD/YYYY')}</option>
            <option value="YYYY-MM-DD">{t('admin:ui.systemSettings.yyyyMmDd', 'YYYY-MM-DD')}</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.defaultCurrency')}</label>
          <select
            value={settings.currency}
            onChange={(e) => handleInputChange('currency', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="EUR">{t('admin:ui.systemSettings.eurEuro', 'EUR (Euro)')}</option>
            <option value="USD">{t('admin:ui.systemSettings.usdUsDollar', 'USD (US Dollar)')}</option>
            <option value="GBP">{t('admin:ui.systemSettings.gbpBritishPound', 'GBP (British Pound)')}</option>
            <option value="RSD">{t('admin:ui.systemSettings.rsdSerbianDinar', 'RSD (Serbian Dinar)')}</option>
            <option value="MKD">{t('admin:ui.systemSettings.mkdMacedonianDenar', 'MKD (Macedonian Denar)')}</option>
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.siteDescription')}</label>
        <textarea
          value={settings.siteDescription}
          onChange={(e) => handleInputChange('siteDescription', e.target.value)}
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>
    </div>
  );
};

export default GeneralSettingsTab;
