import type { RefusalCode } from './listingRefusal';

export interface RefusalText { title: string; text: string; /** One line, for a listing's card. */ short: string }

/** English texts; the other languages are in `myPlan.json` under `refusal.<code>`. */
export const REFUSAL_TEXTS: Record<RefusalCode, RefusalText> = {
  FREE_LISTING_LIMIT_REACHED: {
    title: 'You already have {{limit}} listings online', text: 'Get Pro to post more, or take one offline first.',
    short: 'You already have {{limit}} listings online. Get Pro, or take one offline first.',
  },
  MONTHLY_LISTING_LIMIT_REACHED: {
    title: 'All your listings for this month are used', text: 'You have used all {{limit}}. New ones start on {{date}}. A bigger plan gives you more.',
    short: 'You have used all {{limit}} listings for this month.',
  },
  YEARLY_LISTING_LIMIT_REACHED: {
    title: 'All your listings for this year are used', text: 'You have used all {{limit}}. New ones start on {{date}}, or you can ask us for more.',
    short: 'You have used all {{limit}} listings for this year.',
  },
  AGENCY_LISTING_LIMIT_REACHED: {
    title: 'Your agency has used all its listings', text: 'All {{limit}} for this year are used. You can still post as a private seller.',
    short: 'Your agency has used all {{limit}} listings for this year.',
  },
  AGENCY_PLAN_ENDED: {
    title: "Your agency's plan has ended", text: 'Nobody can post for the agency until it is renewed. You can still post as a private seller.',
    short: "Your agency's plan has ended, so nobody can post for it now.",
  },
};
