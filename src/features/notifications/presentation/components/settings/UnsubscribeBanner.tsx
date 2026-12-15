import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle } from 'lucide-react';
import { replaceQueryString } from '@/src/app/router/navigation';

/** Readable name for each `type` the unsubscribe link may carry back. */
const UNSUBSCRIBE_LABELS: Record<string, string> = {
  all: 'all promotional emails',
  messages: 'new message',
  propertyAlerts: 'property alert',
  priceDrops: 'price drop',
  weeklyStats: 'weekly stats',
  cityMarketUpdates: 'city market update',
  marketing: 'marketing',
};

const UnsubscribeBanner: React.FC = () => {
  const { t } = useTranslation();
  const [type, setType] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const val = params.get('unsubscribed');
    if (val) {
      setType(val);
      // Clean the query param from the URL without a page reload
      replaceQueryString('');
    }
  }, []);

  if (!type) return null;

  const label = type === 'all'
    ? UNSUBSCRIBE_LABELS.all
    : `${UNSUBSCRIBE_LABELS[type] ?? type} emails`;

  return (
    <div className="flex items-start gap-3 rounded-2xl bg-green-50/80 border border-green-200/60 px-4 py-3.5 text-sm text-green-800">
      <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-green-600" />
      <div>
        <p className="font-semibold">{t('account:ui.notificationSettingsSection.youVeBeenUnsubscribed', 'You\'ve been unsubscribed')}</p>
        <p className="text-xs text-green-700 mt-0.5">
          {t('account:ui.notificationSettingsSection.youLlNoLongerReceive', 'You\'ll no longer receive')} <strong>{label}</strong>{t('account:ui.notificationSettingsSection.useTheTogglesBelowTo', '. Use the toggles below to adjust anytime.')}
        </p>
      </div>
    </div>
  );
};

export default UnsubscribeBanner;
