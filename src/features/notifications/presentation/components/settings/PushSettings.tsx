import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, BellOff, CheckCircle, AlertTriangle } from 'lucide-react';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import ToggleRow from './ToggleRow';

const isDev = import.meta.env.DEV;
const isSecureContext = typeof window !== 'undefined' && window.isSecureContext;

/** The Web Push switch for this device, with what to do when it is unavailable or blocked. */
const PushSettings: React.FC = () => {
  const { t } = useTranslation(['account']);
  const { isSupported, permission, isSubscribed, isLoading, subscribe, unsubscribe, error } = usePushNotifications();
  const [testSent, setTestSent] = useState(false);

  const handleToggle = async () => {
    if (isSubscribed) await unsubscribe();
    else await subscribe();
  };

  const sendTestNotification = async () => {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      new Notification('BalkanEstate — Test Notification', {
        body: 'Browser notifications are working correctly in development.',
        icon: '/icons/icon-192x192.png',
        tag: 'dev-test',
      });
      setTestSent(true);
      setTimeout(() => setTestSent(false), 3000);
    }
  };

  const statusBanner = () => {
    if (!isSupported && permission === 'unsupported') {
      if (isDev && !isSecureContext) {
        return (
          <div className="mt-3 space-y-2">
            <div className="flex items-start gap-2 rounded-xl bg-amber-50/60 border border-amber-200/50 px-3 py-2.5 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>
                <strong>{t('account:ui.notificationSettingsSection.developmentMode', 'Development mode:')}</strong> {t('account:ui.notificationSettingsSection.webPushRequiresHttpsOr', 'Web Push requires HTTPS or')}{' '}
                <code className="font-mono bg-amber-100/60 px-1 rounded">localhost</code>{t('account:ui.notificationSettingsSection.accessTheAppVia', '. Access the app via')}{' '}
                <code className="font-mono bg-amber-100/60 px-1 rounded">http://localhost:PORT</code> {t('account:ui.notificationSettingsSection.insteadOfAnIpAddress', 'instead of an IP address to enable full push subscription testing.')}
              </span>
            </div>
            <button
              type="button"
              onClick={sendTestNotification}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/5 hover:bg-primary/10 px-3 py-2 text-xs font-medium text-primary transition-colors"
            >
              <Bell className="w-3.5 h-3.5" />
              {testSent ? t('account:ui.notificationSettingsSection.notificationSent', 'Notification sent!') : t('account:ui.notificationSettingsSection.sendTestBrowserNotification', 'Send test browser notification')}
            </button>
          </div>
        );
      }
      return (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50/60 border border-amber-200/50 px-3 py-2.5 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{t('account:notifications.pushUnsupported', 'Push notifications require HTTPS and a modern browser. They are not available in this environment.')}</span>
        </div>
      );
    }
    if (permission === 'denied') {
      return (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50/60 border border-red-200/50 px-3 py-2.5 text-xs text-red-800">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{t('account:notifications.pushBlockedHelp', 'Notifications are blocked. Open your browser site settings and allow notifications for this site, then reload.')}</span>
        </div>
      );
    }
    if (isSubscribed) {
      return (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-green-50/60 border border-green-200/50 px-3 py-2.5 text-xs text-green-800">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{t('account:notifications.pushActive', 'Push notifications are active on this device. You will receive instant alerts even when the app is closed.')}</span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white/30 backdrop-blur-sm border border-white/40 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-1">
        <Bell className="w-4 h-4 text-primary" />
        <h4 className="font-semibold text-neutral-800 text-sm">{t('account:notifications.pushTitle', 'Push Notifications')}</h4>
      </div>
      <p className="text-xs text-neutral-500 mb-4 ml-6">
        {t('account:notifications.pushSubtitle', 'Receive instant alerts on this device — even when the app is in the background.')}
      </p>

      <ToggleRow
        icon={isSubscribed ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
        label={t('account:notifications.push', 'Push Notifications')}
        description={
          permission === 'denied'
            ? t('account:notifications.pushDenied', 'Blocked in browser settings')
            : isSubscribed
              ? t('account:notifications.pushEnabled', 'Receiving push notifications on this device')
              : t('account:notifications.pushDisabled', 'Enable to get instant alerts on this device')
        }
        checked={isSubscribed}
        disabled={!isSupported || permission === 'denied'}
        loading={isLoading}
        badge={permission === 'denied' ? 'blocked' : undefined}
        onChange={handleToggle}
      />

      {error && (
        <p className="mt-2 ml-4 text-xs text-red-600 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          {error}
        </p>
      )}

      {statusBanner()}
    </div>
  );
};

export default PushSettings;
