import { apiRequest } from '@/src/shared/api';
import { hasConsentFor } from '@/src/shared/utils/cookieConsent';

export type VisitorEventType =
  | 'page_view'
  | 'button_click'
  | 'subscription_button_click'
  | 'subscription_modal_opened'
  | 'subscription_checkout_started';

const VISIT_KEY = 'balkanestate_visit';
let visitWithoutStorage = '';

const newVisit = (): string => Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('');

/** A random number for this tab's visit. It says nothing about who it is and goes when the tab is closed. */
const currentVisit = (): string => {
  try {
    const known = sessionStorage.getItem(VISIT_KEY);
    if (known) return known;
    const visit = newVisit();
    sessionStorage.setItem(VISIT_KEY, visit);
    return visit;
  } catch {
    visitWithoutStorage ||= newVisit();
    return visitWithoutStorage;
  }
};

/** For a visitor who no longer allows statistics. */
export const forgetVisit = (): void => {
  visitWithoutStorage = '';
  try { sessionStorage.removeItem(VISIT_KEY); } catch { /* nothing was kept */ }
};

/**
 * Counts something for the admin's heatmap, only for visitors who allowed
 * analytics cookies. It never gets in the visitor's way: a failure is dropped.
 */
export const recordVisitorEvent = (eventType: VisitorEventType, label?: string): void => {
  if (!hasConsentFor('analytics')) return;
  const body = { eventType, label, sessionId: currentVisit(), pagePath: window.location.pathname };
  void apiRequest('/analytics/track', { method: 'POST', body, requiresAuth: true }).catch(() => undefined);
};
