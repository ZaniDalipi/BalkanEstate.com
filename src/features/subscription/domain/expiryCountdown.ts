import { countdownParts } from '@/src/features/listing-events';

/** From this many days before the end, the time left is counted down to the second. */
export const COUNTDOWN_FROM_DAYS = 7;

export interface PlanEnd {
  daysRemaining: number;
  isExpired: boolean;
  /** A plan that renews itself does not end, so there is nothing to count down to. */
  autoRenewing: boolean;
}

export const showsCountdown = ({ daysRemaining, isExpired, autoRenewing }: PlanEnd): boolean =>
  !isExpired && !autoRenewing && daysRemaining > 0 && daysRemaining <= COUNTDOWN_FROM_DAYS;

export type CountdownUnit = 'days' | 'hours' | 'minutes' | 'seconds';

export interface CountdownTile {
  unit: CountdownUnit;
  value: number;
  /** Two digits for everything but days, so the tiles don't jump as they tick. */
  text: string;
}

/** The tiles to show until `expiresAt`: days only while there is a full one left. */
export const countdownTiles = (expiresAt: string, now: Date): { tiles: CountdownTile[]; done: boolean } => {
  const { days, hours, minutes, seconds, done } = countdownParts(expiresAt, now);
  const tile = (unit: CountdownUnit, value: number): CountdownTile => ({
    unit, value, text: unit === 'days' ? String(value) : String(value).padStart(2, '0'),
  });
  const time = [tile('hours', hours), tile('minutes', minutes), tile('seconds', seconds)];
  return { tiles: days > 0 ? [tile('days', days), ...time] : time, done };
};
