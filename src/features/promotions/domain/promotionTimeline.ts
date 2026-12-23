/** Time left on a promotion: the countdown and the card's progress and warnings. */

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
}

export function timeRemaining(endDate: number, now: number = Date.now()): TimeRemaining {
  const total = endDate - now;
  if (total <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0 };
  return {
    days: Math.floor(total / DAY),
    hours: Math.floor((total % DAY) / HOUR),
    minutes: Math.floor((total % HOUR) / MINUTE),
    seconds: Math.floor((total % MINUTE) / SECOND),
    total,
  };
}

export interface PromotionTimeline {
  /** Share of the promotion already used, 0–100. */
  progressPercent: number;
  daysRemaining: number;
  /** Ends within three days. */
  isExpiringSoon: boolean;
  isExpired: boolean;
}

export function promotionTimeline(
  p: { promotionStartDate?: number; promotionEndDate?: number; isPromoted?: boolean },
  now: number,
): PromotionTimeline {
  const end = p.promotionEndDate || 0;
  const start = p.promotionStartDate || 0;
  const duration = end - start;
  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, ((now - start) / duration) * 100)) : 0;
  const daysRemaining = Math.ceil((end - now) / DAY);
  return {
    progressPercent,
    daysRemaining,
    isExpiringSoon: daysRemaining > 0 && daysRemaining <= 3,
    isExpired: end <= now || p.isPromoted === false,
  };
}

/** A refused auto-extend change whose message says the promotion has ended. */
export const isEndedPromotionError = (message: string): boolean => message.toLowerCase().includes('expired');
