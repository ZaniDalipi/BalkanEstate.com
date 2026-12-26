import type { AnalyticsCategory, AnalyticsEventType } from '../../../models/Analytics';

/** What the website may report about a visit. Everything else in the activity log is written by the server itself. */
const EVENTS = {
  page_view: { category: 'navigation', action: 'Viewed a page' },
  button_click: { category: 'navigation', action: 'Used a button' },
  subscription_button_click: { category: 'subscription', action: 'Chose a plan' },
  subscription_modal_opened: { category: 'subscription', action: 'Opened the payment window' },
  subscription_checkout_started: { category: 'subscription', action: 'Started to pay' },
} as const satisfies Partial<Record<AnalyticsEventType, { category: AnalyticsCategory; action: string }>>;

type VisitorEventType = keyof typeof EVENTS;

export interface VisitorEvent {
  eventType: VisitorEventType;
  category: AnalyticsCategory;
  action: string;
  sessionId: string;
  pagePath: string;
  label?: string;
}

export type ReadEvent = { ok: true; value: VisitorEvent } | { ok: false; error: string };

const MAX_PATH = 300;
const SESSION_ID = /^[\w-]{8,64}$/;
/** A button's or a plan's own name, never text a person typed. */
const NAME = /^[\w.-]{1,80}$/;

const isEventType = (value: unknown): value is VisitorEventType => typeof value === 'string' && Object.keys(EVENTS).includes(value);

/** The page without the language in front and without what follows "?", which can hold private things. */
export const pageOf = (path: string): string => {
  const page = path.split(/[?#]/)[0].replace(/^\/[a-z]{2}(?=\/|$)/, '').replace(/\/+$/, '');
  return page || '/';
};

/** "/property/house-in-tirana" is one of the "/property/…" pages: paths through the site are compared by these. */
export const pageGroupOf = (page: string): string => {
  const [, section = '', ...rest] = page.split('/');
  return rest.length ? `/${section}/…` : `/${section}`;
};

/** Reads what a browser sent, which can be anything. */
export const readVisitorEvent = (body: unknown): ReadEvent => {
  const { eventType, sessionId, pagePath, label } = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (!isEventType(eventType)) return { ok: false, error: 'Unknown event' };
  if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) return { ok: false, error: 'Invalid session' };
  if (typeof pagePath !== 'string' || !pagePath.startsWith('/') || pagePath.length > MAX_PATH) return { ok: false, error: 'Invalid page' };
  const page = pageOf(pagePath);
  const event = { eventType, ...EVENTS[eventType], sessionId, pagePath: page };
  if (eventType === 'page_view') return { ok: true, value: { ...event, label: pageGroupOf(page) } };
  if (typeof label !== 'string' || !NAME.test(label)) return { ok: false, error: 'Invalid name' };
  return { ok: true, value: { ...event, label } };
};
