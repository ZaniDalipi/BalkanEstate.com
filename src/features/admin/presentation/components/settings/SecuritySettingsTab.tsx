import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SystemSettingsData } from '../../../domain/systemSettings';

/** The security tab: verification, sessions and sign-in limits. */
const SecuritySettingsTab: React.FC<{ settings: SystemSettingsData; handleInputChange: (key: string, value: string | number | boolean) => void }> = ({ settings, handleInputChange }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {[
          { key: 'requireEmailVerification', label: t('admin:settings.requireEmailVerification'), desc: t('admin:settings.requireEmailVerificationDesc') },
          { key: 'requireAgentVerification', label: t('admin:settings.requireAgentVerification'), desc: t('admin:settings.requireAgentVerificationDesc') },
          { key: 'adminVPNRequired', label: t('admin:settings.adminVPNRequired'), desc: t('admin:settings.adminVPNRequiredDesc') },
          { key: 'enableTwoFactor', label: t('admin:settings.twoFactorAuth'), desc: t('admin:settings.twoFactorAuthDesc') },
        ].map(item => (
          <div key={item.key} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900">{item.label}</p>
              <p className="text-sm text-gray-500">{item.desc}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings[item.key as keyof SystemSettingsData] as boolean}
                onChange={(e) => handleInputChange(item.key, e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-300 peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.sessionTimeout')}</label>
          <input
            type="number"
            value={settings.sessionTimeout}
            onChange={(e) => handleInputChange('sessionTimeout', parseInt(e.target.value))}
            min={5}
            max={120}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.maxLoginAttempts')}</label>
          <input
            type="number"
            value={settings.maxLoginAttempts}
            onChange={(e) => handleInputChange('maxLoginAttempts', parseInt(e.target.value))}
            min={3}
            max={10}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>
    </div>
  );
};

export default SecuritySettingsTab;
