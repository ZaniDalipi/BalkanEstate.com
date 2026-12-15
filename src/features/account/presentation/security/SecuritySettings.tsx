import React from 'react';
import { useTranslation } from 'react-i18next';
import { NotificationSettingsSection } from '@/src/features/notifications';
import ChangePasswordSection from './ChangePasswordSection';
import DeleteAccountSection from './DeleteAccountSection';
import LoginHistorySection from './LoginHistorySection';
import LogoutAllCard from './LogoutAllCard';

/** The Security tab: notifications, password, sign out everywhere, sign-in history, delete account. */
const SecuritySettings: React.FC<{ logoutAllDevices: () => Promise<void> }> = ({ logoutAllDevices }) => {
  const { t } = useTranslation(['account']);
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-neutral-800 mb-2">{t('security.title')}</h2>
        <p className="text-neutral-600">{t('security.description')}</p>
      </div>
      <NotificationSettingsSection />
      <ChangePasswordSection />
      <LogoutAllCard logoutAllDevices={logoutAllDevices} />
      <LoginHistorySection />
      <DeleteAccountSection />
    </div>
  );
};

export default SecuritySettings;
