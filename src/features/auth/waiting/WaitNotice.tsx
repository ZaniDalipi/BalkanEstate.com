import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatWait } from './waitTime';
import type { Wait } from './useWait';

/** Too many wrong tries: how long to wait, counting down. Shows nothing once the wait is over. */
const WaitNotice: React.FC<{ wait: Pick<Wait, 'left' | 'total'>; className?: string }> = ({ wait, className = '' }) => {
  const { t } = useTranslation(['auth']);
  if (wait.left <= 0) return null;
  return (
    <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 ${className}`}>
      {/* Read out once; the changing time beside it is not. */}
      <p role="alert" className="text-sm font-medium text-amber-900">
        {t('auth:wait.message', 'Too many wrong tries. Please wait {{minutes}} min before the next one.', { minutes: Math.ceil(wait.total / 60) })}
      </p>
      <span role="timer" aria-live="off" aria-label={t('auth:wait.timer', 'Time left')} className="text-xl font-bold tabular-nums text-amber-900">
        {formatWait(wait.left)}
      </span>
    </div>
  );
};

export default WaitNotice;
