/** What somebody used of each limit, as `GET /my-usage` answers it. */
export const LIMIT_NAMES = [
  'listings', 'agency_listings', 'saved_searches', 'ai_messages', 'ai_insights', 'image_descriptions', 'room_styles', 'promotion_coupons',
] as const;
export type LimitName = typeof LIMIT_NAMES[number];
/** The ones that start again every month. */
export type MonthlyLimit = 'ai_messages' | 'ai_insights' | 'image_descriptions' | 'room_styles';

export const UNLIMITED = -1;

export interface UsageLine {
  name: LimitName;
  allowed: number;
  used: number;
  left: number;
  renewsAt: string | null;
  /** A paid plan gives more. */
  proHelps: boolean;
  mayAsk: boolean;
  sharedBy: string | null;
  /** When more was asked for, while the team has not answered. */
  askedAt: string | null;
}

export interface Ask { name: LimitName; wanted?: number; message?: string }

export const isUnlimited = ({ allowed }: Pick<UsageLine, 'allowed'>): boolean => allowed === UNLIMITED;

export type Level = 'fine' | 'low' | 'out';
/** How close to the end: low from 80%. */
export const levelOf = ({ allowed, used }: Pick<UsageLine, 'allowed' | 'used'>): Level => {
  if (allowed === UNLIMITED) return 'fine';
  if (used >= allowed) return 'out';
  return used / allowed >= 0.8 ? 'low' : 'fine';
};

export const MOST_WANTED = 10_000;
/** A whole number somebody typed; empty is fine and means "not said". */
export const readWanted = (typed: string): { ok: true; value?: number } | { ok: false } => {
  const text = typed.trim();
  if (text === '') return { ok: true };
  const value = Number(text);
  return /^\d+$/.test(text) && value >= 1 && value <= MOST_WANTED ? { ok: true, value } : { ok: false };
};
