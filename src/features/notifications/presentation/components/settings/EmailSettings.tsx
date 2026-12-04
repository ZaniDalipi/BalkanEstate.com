import React from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, BellOff, Mail, MessageSquare, TrendingDown, Home, BarChart2, Megaphone, Globe2, CheckCircle, AlertTriangle, Loader2, ShieldCheck } from 'lucide-react';
import type { OptionalEmailKey } from '../../../domain/emailPreferences';
import { useEmailPreferences } from '../../hooks/useEmailPreferences';
import ToggleRow from './ToggleRow';

interface EmailPrefRow {
  key: OptionalEmailKey;
  icon: React.ReactNode;
  label: string;
  description: string;
  alwaysOn?: false;
}

const EMAIL_ROWS: EmailPrefRow[] = [
  {
    key: 'messages',
    icon: <MessageSquare className="w-4 h-4" />,
    label: 'New Messages',
    description: 'Email alert when someone sends you a message',
  },
  {
    key: 'propertyAlerts',
    icon: <Home className="w-4 h-4" />,
    label: 'Property Alerts',
    description: 'New listings matching your saved searches',
  },
  {
    key: 'priceDrops',
    icon: <TrendingDown className="w-4 h-4" />,
    label: 'Price Drops',
    description: 'When a saved or watched property drops in price',
  },
  {
    key: 'weeklyStats',
    icon: <BarChart2 className="w-4 h-4" />,
    label: 'Weekly Stats',
    description: 'Performance summary for your listings every week',
  },
  {
    key: 'cityMarketUpdates',
    icon: <Globe2 className="w-4 h-4" />,
    label: 'City Market Updates',
    description: 'Monthly Explore Cities digest when city prices move',
  },
  {
    key: 'marketing',
    icon: <Megaphone className="w-4 h-4" />,
    label: 'Marketing & Promotions',
    description: 'Special offers, platform news and promotions',
  },
];

/** Which optional emails to receive; transactional ones are always on. */
const EmailSettings: React.FC = () => {
  const { t } = useTranslation(['account']);
  const { prefs, savingKey, savingAll, loadError, saveError, saved, allOff, handleToggle, handleToggleAll } = useEmailPreferences();

  return (
    <div className="bg-white/30 backdrop-blur-sm border border-white/40 rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-primary" />
          <h4 className="font-semibold text-neutral-800 text-sm">{t('account:notifications.emailTitle', 'Email Notifications')}</h4>
        </div>
        {prefs && (
          <button
            type="button"
            onClick={() => handleToggleAll(allOff)}
            disabled={savingAll}
            className={`flex-shrink-0 flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl border transition-colors disabled:opacity-50 ${
              allOff
                ? 'border-primary/30 bg-primary/5 text-primary hover:bg-primary/10'
                : 'border-red-200 bg-red-50/60 text-red-600 hover:bg-red-100/60'
            }`}
          >
            {savingAll ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : allOff ? (
              <Bell className="w-3 h-3" />
            ) : (
              <BellOff className="w-3 h-3" />
            )}
            {allOff
              ? t('account:notifications.enableAll', 'Enable all')
              : t('account:notifications.unsubscribeAll', 'Turn off all')}
          </button>
        )}
      </div>
      <p className="text-xs text-neutral-500 mb-4 ml-6">
        {t('account:notifications.emailSubtitle', 'Control which emails we send to your inbox.')}
      </p>

      {allOff && prefs && (
        <div className="mb-3 flex items-start gap-2 rounded-xl bg-amber-50/60 border border-amber-200/50 px-3 py-2.5 text-xs text-amber-800">
          <BellOff className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{t('account:notifications.allOffNotice', 'You\'ve turned off all optional emails. You\'ll still receive transaction and security emails.')}</span>
        </div>
      )}

      {loadError ? (
        <p className="text-sm text-neutral-500 px-4">{t('account:notifications.emailLoadError', 'Could not load preferences.')}</p>
      ) : !prefs ? (
        <div className="space-y-3 px-2">
          {EMAIL_ROWS.map(row => (
            <div key={row.key} className="flex items-center justify-between py-3 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-neutral-200/60 rounded-xl" />
                <div className="space-y-1.5">
                  <div className="h-3 w-32 bg-neutral-200/60 rounded" />
                  <div className="h-2.5 w-48 bg-neutral-100/60 rounded" />
                </div>
              </div>
              <div className="w-11 h-6 bg-neutral-200/60 rounded-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-white/30">
          {EMAIL_ROWS.map(row => (
            <ToggleRow
              key={row.key}
              icon={row.icon}
              label={t(`account:notifications.email_${row.key}`, row.label)}
              description={t(`account:notifications.email_${row.key}_desc`, row.description)}
              checked={prefs[row.key]}
              loading={savingKey === row.key}
              onChange={val => handleToggle(row.key, val)}
            />
          ))}

          {/* Transactional — always on */}
          <ToggleRow
            icon={<ShieldCheck className="w-4 h-4" />}
            label={t('account:notifications.email_transactional', 'Transaction & Security Emails')}
            description={t('account:notifications.email_transactional_desc', 'Payment receipts, email verification, and security alerts')}
            checked={true}
            disabled={true}
            badge="always-on"
          />
        </div>
      )}

      {saveError && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50/60 border border-red-200/50 px-3 py-2 text-xs text-red-800">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          {t('account:notifications.saveError', 'We could not save that change. Your previous setting is still active — please try again.')}
        </div>
      )}

      {saved && !saveError && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-green-50/60 border border-green-200/50 px-3 py-2 text-xs text-green-800">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          {saved === 'all'
            ? (allOff
                ? t('account:notifications.allDisabled', 'All emails turned off')
                : t('account:notifications.allEnabled', 'All emails turned on'))
            : t('account:notifications.saved', 'Preferences saved')}
        </div>
      )}
    </div>
  );
};

export default EmailSettings;
