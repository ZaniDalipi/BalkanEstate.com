import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatWait } from './waitTime';
import type { Wait } from './useWait';

interface Props {
  wait: Pick<Wait, 'left' | 'total'>;
  /** What there was too much of; wrong tries unless said otherwise. */
  reason?: 'tries' | 'accounts' | 'actions';
  className?: string;
}

/** How long to wait, counting down. Shows nothing once the wait is over. */
const WaitNotice: React.FC<Props> = ({ wait, reason = 'tries', className = '' }) => {
  const { t } = useTranslation(['auth']);
  if (wait.left <= 0) return null;
  const minutes = Math.ceil(wait.total / 60);
  return (
    <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 ${className}`}>
      {/* Read out once; the changing time beside it is not. */}
      <p role="alert" className="text-sm font-medium text-amber-900">
        {reason === 'actions' && t('auth:wait.actions', 'You did this many times in a short while. Please wait {{minutes}} min before trying again.', { minutes })}
        {reason === 'accounts' && t('auth:wait.accounts', 'Many accounts were created from this connection. Please wait {{minutes}} min before the next one.', { minutes })}
        {reason === 'tries' && t('auth:wait.message', 'Too many wrong tries. Please wait {{minutes}} min before the next one.', { minutes })}
      </p>
      <span role="timer" aria-live="off" aria-label={t('auth:wait.timer', 'Time left')} className="text-xl font-bold tabular-nums text-amber-900">
        {formatWait(wait.left)}
      </span>
    </div>
  );
};

export default WaitNotice;
