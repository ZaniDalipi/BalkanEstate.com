import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { timeRemaining, type TimeRemaining } from '../../../domain/promotionTimeline';

const Unit: React.FC<{ value: string | number; label: string }> = ({ value, label }) => (
  <div className="flex flex-col items-center bg-neutral-100 px-2 py-1 rounded">
    <span className="text-lg font-bold text-neutral-800">{value}</span>
    <span className="text-[10px] text-neutral-500">{label}</span>
  </div>
);
const Colon = () => <span className="text-neutral-400 font-bold">:</span>;
const pad = (n: number) => String(n).padStart(2, '0');

/** Days, hours, minutes and seconds left, ticking every second. */
const CountdownTimer: React.FC<{ endDate: number }> = ({ endDate }) => {
  const { t } = useTranslation('seller');
  const [left, setLeft] = useState<TimeRemaining>(() => timeRemaining(endDate));

  useEffect(() => {
    const interval = setInterval(() => setLeft(timeRemaining(endDate)), 1000);
    return () => clearInterval(interval);
  }, [endDate]);

  if (left.total <= 0) return <span className="text-red-600 font-semibold">{t('promotionCard.expired', 'Expired')}</span>;

  return (
    <div className="flex items-center gap-1">
      {left.days > 0 && <Unit value={left.days} label={t('promotionCard.days', 'days')} />}
      <Unit value={pad(left.hours)} label={t('promotionCard.hrs', 'hrs')} />
      <Colon />
      <Unit value={pad(left.minutes)} label={t('promotionCard.min', 'min')} />
      <Colon />
      <Unit value={pad(left.seconds)} label={t('promotionCard.sec', 'sec')} />
    </div>
  );
};

export default CountdownTimer;
