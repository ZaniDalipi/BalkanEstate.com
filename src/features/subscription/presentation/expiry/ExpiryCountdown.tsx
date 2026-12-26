import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/src/features/listing-events';
import { countdownTiles, type CountdownTile } from '../../domain/expiryCountdown';

/** The server decides when a plan has ended; a clock that runs ahead asks again until it has. */
const ASK_AGAIN_MS = 15_000;

const TONES = {
  /** On the amber header of the warning. */
  warning: { tile: 'bg-white/95 text-amber-900', unit: 'text-amber-800' },
  /** On the coloured plan card. */
  plan: { tile: 'bg-white/20 text-white', unit: 'text-white/80' },
} as const;

interface Props {
  expiresAt: string;
  tone: keyof typeof TONES;
  /** The time is up: load the plan again. */
  onReachedZero?: () => void;
}

/** Days, hours, minutes and seconds until a plan ends, ticking every second. */
const ExpiryCountdown: React.FC<Props> = ({ expiresAt, tone, onReachedZero }) => {
  const { t } = useTranslation('subscription');
  const now = useNow(1000);
  const { tiles, done } = countdownTiles(expiresAt, now);
  const reachedZero = useRef(onReachedZero);
  reachedZero.current = onReachedZero;

  useEffect(() => {
    if (!done) return undefined;
    reachedZero.current?.();
    const id = window.setInterval(() => reachedZero.current?.(), ASK_AGAIN_MS);
    return () => window.clearInterval(id);
  }, [done]);

  const unitLabel = ({ unit, value }: CountdownTile): string => {
    switch (unit) {
      case 'days': return value === 1 ? t('subscription:countdown.day', 'day') : t('subscription:countdown.days', 'days');
      case 'hours': return t('subscription:countdown.hours', 'hr');
      case 'minutes': return t('subscription:countdown.minutes', 'min');
      case 'seconds': return t('subscription:countdown.seconds', 'sec');
    }
  };

  const colours = TONES[tone];
  const spoken = tiles.map((tile) => `${tile.value} ${unitLabel(tile)}`).join(' ');

  return (
    // A timer is not read out on every tick, only when the reader gets to it
    <div role="timer" aria-label={`${t('subscription:management.timeRemaining', 'Time Remaining')}: ${spoken}`}
      className="flex justify-center gap-1.5">
      {tiles.map((tile) => (
        <div key={tile.unit} aria-hidden="true" className={`min-w-[2.75rem] flex-1 max-w-[4.5rem] rounded-lg px-1 py-1.5 text-center ${colours.tile}`}>
          <div className="text-xl font-bold leading-tight tabular-nums">{tile.text}</div>
          <div className={`text-[11px] leading-tight ${colours.unit}`}>{unitLabel(tile)}</div>
        </div>
      ))}
    </div>
  );
};

export default ExpiryCountdown;
