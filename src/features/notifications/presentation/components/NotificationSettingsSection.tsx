import React from 'react';
import { useTranslation } from 'react-i18next';
import UnsubscribeBanner from './settings/UnsubscribeBanner';
import PushSettings from './settings/PushSettings';
import EmailSettings from './settings/EmailSettings';

/** Account → Notifications: the unsubscribe confirmation, push on this device, and email. */
const NotificationSettingsSection: React.FC = () => {
  const { t } = useTranslation(['account']);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-neutral-800">{t('account:notifications.title', 'Notification Settings')}</h2>
        <p className="text-sm text-neutral-500 mt-0.5">{t('account:notifications.subtitle', 'Choose how and when we reach out to you.')}</p>
      </div>

      <UnsubscribeBanner />
      <PushSettings />
      <EmailSettings />
    </div>
  );
};

export default NotificationSettingsSection;
