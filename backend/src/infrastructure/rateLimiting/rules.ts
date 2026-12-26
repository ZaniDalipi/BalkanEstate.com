const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export interface RateRule {
  windowMs: number;
  max: number;
  /**
   * Who shares one counter: a visitor (address), the signed-in account (the address without one),
   * or a visitor doing one and the same thing.
   */
  per: 'visitor' | 'account' | 'action';
  /** What is counted; everything by default. */
  counts?: 'failures' | 'writes';
  message: string;
  /** Addresses (below the mount point) that are counted elsewhere or not at all. */
  except?: readonly string[];
}

const rule = (per: RateRule['per'], max: number, windowMs: number, message: string, counts?: RateRule['counts']): RateRule => ({ per, max, windowMs, message, counts });

const AGAIN = 'You did this many times in a short while. Please wait before trying again.';

/**
 * Every limit of the API, in one place. They stop floods and guessing; browsing,
 * search engines and imports stay far below them. A number can be changed
 * without a release with RATE_LIMITS="login=50,upload=500".
 */
export const RATE_RULES = {
  /** All of /api. Moving the map fires a burst of requests each time, so this is only for scrapers and runaway scripts. */
  general: {
    ...rule('visitor', 3000, 5 * MINUTE, "You're moving a little fast — please wait a moment and try again."),
    except: ['/health', '/image-proxy'],
  },

  // On every change of the API at once, see repeatLimits.ts. A person stays far below; a loop does not.
  /** One change repeated by one visitor. */
  actionMinute: rule('action', 30, MINUTE, AGAIN),
  actionQuarter: rule('action', 120, 15 * MINUTE, AGAIN),
  actionHour: rule('action', 300, HOUR, AGAIN),
  /** Changes people make in a row: hearts, chat, sorting photos. */
  quickMinute: rule('action', 120, MINUTE, AGAIN),
  /** All changes of one visitor together, for a script that takes turns. */
  writes: rule('visitor', 1000, 15 * MINUTE, AGAIN),

  imageProxy: rule('visitor', 1500, 5 * MINUTE, 'Too many image requests. Please try again shortly.'),

  auth: rule('visitor', 600, 15 * MINUTE, 'Too many requests. Please try again later.'),
  /** Wrong passwords only, so an office behind one address can sign in. Each account has its own lock besides. */
  login: rule('visitor', 30, 15 * MINUTE, 'Too many login attempts. Please try again later.', 'failures'),
  signup: rule('visitor', 30, HOUR, 'Too many signup attempts. Please try again later.'),
  recovery: rule('visitor', 30, HOUR, 'Too many attempts. Please try again later.'),
  refresh: rule('visitor', 600, 15 * MINUTE, 'Too many requests. Please try again later.'),
  admin: rule('visitor', 1500, 15 * MINUTE, 'Too many requests. Please try again shortly.'),

  write: rule('account', 300, 15 * MINUTE, 'Too many write requests. Please slow down and try again shortly.'),
  feeds: rule('visitor', 600, 15 * MINUTE, 'Too many requests. Please try again shortly.'),
  upload: rule('account', 300, HOUR, 'You have uploaded too many files. Please try again later.'),
  uploadDay: rule('account', 1500, 24 * HOUR, 'You have reached the number of files for today. Please try again tomorrow.'),
  message: rule('account', 200, HOUR, 'You are sending messages too fast. Please slow down.'),
  video: rule('account', 10, HOUR, 'You have made many videos recently. Please try again later.'),

  payment: rule('visitor', 30, HOUR, 'Too many payment attempts. Please try again later.', 'writes'),
  code: rule('visitor', 60, 15 * MINUTE, 'Too many validation attempts. Please try again later.'),

  ai: rule('account', 60, HOUR, 'You have made too many AI requests. Please try again later.'),
  roomStyle: rule('account', 3, MINUTE, "You're generating too fast. Please wait a moment and try again."),
  valuation: rule('account', 30, HOUR, 'Too many requests. Please try again later.'),
  valuationWrite: rule('account', 20, 15 * MINUTE, 'Too many requests. Please try again later.'),

  inquiry: rule('visitor', 30, HOUR, 'Too many inquiries sent. Please try again later.'),
  unitInquiry: rule('visitor', 30, HOUR, 'Too many inquiries sent. Please try again later.'),
  agentRequest: rule('visitor', 10, HOUR, 'Too many requests sent. Please try again later.'),
  viewing: rule('visitor', 30, HOUR, 'Too many viewing requests. Please try again later.'),
  rsvp: rule('visitor', 30, HOUR, 'Too many sign-ups. Please try again later.'),

  tracking: rule('visitor', 600, 5 * MINUTE, 'Too many requests. Please try again later.'),
  linkLookup: rule('visitor', 60, 15 * MINUTE, 'Too many links. Please try again in a few minutes.'),
  geocoding: rule('visitor', 600, 15 * MINUTE, 'Too many address searches. Please try again in a few minutes.'),
  routing: rule('visitor', 60, 15 * MINUTE, 'Too many route requests. Please try again in a few minutes.'),
  terrain: rule('visitor', 60, 15 * MINUTE, 'Too many terrain requests. Please try again in a few minutes.'),
  pushSubscribe: rule('visitor', 20, 15 * MINUTE, 'Too many push subscription requests. Please try again later.'),
  pushKey: rule('visitor', 60, 15 * MINUTE, 'Too many requests. Please try again later.'),
} as const satisfies Record<string, RateRule>;

export type RateRuleName = keyof typeof RATE_RULES;

/** Numbers set for this installation. An unknown name or a number below 1 changes nothing. */
export const parseRateLimits = (value: string | undefined): Partial<Record<RateRuleName, number>> => {
  const limits: Partial<Record<RateRuleName, number>> = {};
  for (const entry of (value ?? '').split(',')) {
    const [name, max] = entry.split('=').map((part) => part.trim());
    if (Object.prototype.hasOwnProperty.call(RATE_RULES, name) && /^[1-9]\d{0,6}$/.test(max ?? '')) limits[name as RateRuleName] = Number(max);
  }
  return limits;
};
