import React from 'react';
import { useTranslation } from 'react-i18next';
import ExpiryCountdown from '../../expiry/ExpiryCountdown';
import { showsCountdown, type PlanEnd } from '../../../domain/expiryCountdown';

interface Props extends PlanEnd {
  expiresAt: string;
  daysUsed: number;
  totalDays: number;
  progressPercent: number;
  onReachedZero: () => void;
  /** Left out when this plan can't be bought again from here. */
  onRenew?: () => void;
}

/** The time a plan has left: in days, and to the second in its last week. */
const PlanTimeLeft: React.FC<Props> = ({ expiresAt, daysRemaining, isExpired, autoRenewing, daysUsed, totalDays, progressPercent, onReachedZero, onRenew }) => {
  const { t } = useTranslation('subscription');
  const isEnding = showsCountdown({ daysRemaining, isExpired, autoRenewing });

  return (
    <div className={`bg-white/20 backdrop-blur-sm rounded-xl p-4 min-w-[200px] flex-shrink-0 ${isEnding ? 'md:min-w-[260px]' : 'md:min-w-[220px]'}`}>
      {isEnding ? (
        <div className="mb-3">
          <p className="mb-2 text-sm text-white/80">{t('management.timeRemaining', 'Time Remaining')}</p>
          <ExpiryCountdown expiresAt={expiresAt} tone="plan" onReachedZero={onReachedZero} />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-white/80">{t('management.timeRemaining', 'Time Remaining')}</span>
            <span className="text-2xl font-bold">{daysRemaining}</span>
          </div>
          <div className="text-xs text-white/70 text-right mb-2">
            {daysRemaining === 1 ? t('management.dayLeft', 'day left') : t('management.daysLeft', 'days left')}
          </div>
        </>
      )}
      <div className="w-full bg-white/30 rounded-full h-3 overflow-hidden">
        <div className="bg-white h-full rounded-full transition-all duration-500 relative" style={{ width: `${100 - progressPercent}%` }} />
      </div>
      <div className="flex justify-between text-xs text-white/70 mt-2">
        <span>{daysUsed} {t('management.used', 'used')}</span>
        <span>{totalDays} {t('management.total', 'total')}</span>
      </div>
      {isEnding && onRenew && (
        <button type="button" onClick={onRenew}
          className="mt-3 min-h-[44px] w-full rounded-lg bg-white px-4 text-sm font-semibold text-neutral-900 transition-colors hover:bg-white/90">
          {t('ui.subscriptionExpiryModals.renewNow', 'Renew Now →')}
        </button>
      )}
    </div>
  );
};

export default PlanTimeLeft;
