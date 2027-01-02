/** Everything a plan limits, and where the amount comes from. */
export const LIMITS = [
  'listings', 'agency_listings', 'saved_searches', 'ai_messages', 'ai_insights', 'image_descriptions', 'room_styles', 'promotion_coupons',
] as const;
export type LimitName = (typeof LIMITS)[number];

export const UNLIMITED = -1;

/** What one person has of one limit now. */
export interface UsageLine {
  name: LimitName;
  /** -1 when there is no limit. */
  allowed: number;
  used: number;
  left: number;
  /** When new ones start; null for what can be used at once. */
  renewsAt: Date | null;
  /** A paid plan would give more. */
  proHelps: boolean;
  /** This person can ask the team for more. */
  mayAsk: boolean;
  /** The agency this is shared with. */
  sharedBy: string | null;
}

type Counted = Pick<UsageLine, 'name' | 'allowed' | 'used'> & Partial<Omit<UsageLine, 'name' | 'allowed' | 'used' | 'left'>>;

export const usageLine = ({ allowed, used, mayAsk = true, renewsAt = null, proHelps = false, sharedBy = null, ...line }: Counted): UsageLine => ({
  ...line, allowed, used, renewsAt, proHelps, sharedBy,
  left: allowed === UNLIMITED ? UNLIMITED : Math.max(0, allowed - used),
  mayAsk: mayAsk && allowed !== UNLIMITED,
});

/** In the words of emails and notifications. */
export const LIMIT_WORDS: Record<LimitName, string> = {
  listings: 'listings', agency_listings: 'agency listings', saved_searches: 'saved searches', ai_messages: 'AI messages', ai_insights: 'neighborhood insights',
  image_descriptions: 'AI photo descriptions', room_styles: 'AI room styles', promotion_coupons: 'promotion coupons',
};
