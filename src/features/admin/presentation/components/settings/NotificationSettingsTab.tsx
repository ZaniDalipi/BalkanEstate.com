import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SystemSettingsData } from '../../../domain/systemSettings';
import { AdminAlertEmailsCard } from './AdminAlertEmailsCard';

/** The notifications tab: which events send admin email, and to whom. */
const NotificationSettingsTab: React.FC<{ settings: SystemSettingsData; handleInputChange: (key: string, value: string | number | boolean) => void }> = ({ settings, handleInputChange }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="space-y-6">
      <AdminAlertEmailsCard />
      <div className="space-y-4">
        {[
          { key: 'notifyNewUser', label: t('admin:settings.notifyNewUser'), desc: t('admin:settings.notifyNewUserDesc') },
          { key: 'notifyNewProperty', label: t('admin:settings.notifyNewProperty'), desc: t('admin:settings.notifyNewPropertyDesc') },
          { key: 'notifyNewInquiry', label: t('admin:settings.notifyNewInquiry'), desc: t('admin:settings.notifyNewInquiryDesc') },
          { key: 'notifyAgentVerification', label: t('admin:settings.notifyAgentVerification'), desc: t('admin:settings.notifyAgentVerificationDesc') },
          { key: 'dailyDigest', label: t('admin:settings.dailyDigest'), desc: t('admin:settings.dailyDigestDesc') },
          { key: 'weeklyReport', label: t('admin:settings.weeklyReport'), desc: t('admin:settings.weeklyReportDesc') },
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
    </div>
  );
};

export default NotificationSettingsTab;
