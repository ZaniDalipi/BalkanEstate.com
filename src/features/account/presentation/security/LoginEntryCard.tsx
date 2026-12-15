import React from 'react';
import { useTranslation } from 'react-i18next';
import { browserOf, formatLoginTime, type LoginEntry } from '../../domain/loginHistory';

/** One sign-in attempt: success or failure, when, from where and with what. */
const LoginEntryCard: React.FC<{ entry: LoginEntry }> = ({ entry }) => {
  const { t } = useTranslation(['account']);
  const browser = browserOf(entry.userAgent);
  const device = browser === 'unknown' ? t('security.unknown') : browser === 'other' ? t('security.unknownBrowser') : browser;
  return (
    <div className="bg-white/50 backdrop-blur-sm rounded-xl p-3 border border-white/40">
      <div className="flex items-center gap-2">
        {entry.success ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">✓ {t('security.success')}</span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">✗ {t('security.failed')}</span>
        )}
        <span className="text-xs text-gray-600">{formatLoginTime(entry.timestamp)}</span>
      </div>
      <div className="mt-1 text-xs text-gray-600">
        <p className="flex items-center gap-1">
          <span className="font-medium">{t('security.ip')}:</span> {entry.ipAddress || t('security.unknown')}
        </p>
        <p className="flex items-center gap-1">
          <span className="font-medium">{t('security.device')}:</span> {device}
        </p>
        {!entry.success && entry.failureReason && (
          <p className="flex items-center gap-1 text-red-600">
            <span className="font-medium">{t('security.reason')}:</span> {entry.failureReason}
          </p>
        )}
      </div>
    </div>
  );
};

export default LoginEntryCard;
