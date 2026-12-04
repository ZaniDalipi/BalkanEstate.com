/** Which emails the reader receives; transactional ones cannot be turned off. */
export interface EmailPreferences {
  weeklyStats: boolean;
  propertyAlerts: boolean;
  priceDrops: boolean;
  messages: boolean;
  cityMarketUpdates: boolean;
  marketing: boolean;
  transactional: boolean;
}

export type OptionalEmailKey = keyof Omit<EmailPreferences, 'transactional'>;

export const OPTIONAL_EMAIL_KEYS: OptionalEmailKey[] = [
  'messages', 'propertyAlerts', 'priceDrops', 'weeklyStats', 'cityMarketUpdates', 'marketing',
];

/** Every optional email on (or off); transactional stays as it is. */
export function withAllOptional(prefs: EmailPreferences, enable: boolean): EmailPreferences {
  const updated = { ...prefs };
  OPTIONAL_EMAIL_KEYS.forEach(k => { updated[k] = enable; });
  return updated;
}

export const allOptionalOff = (prefs: EmailPreferences): boolean => OPTIONAL_EMAIL_KEYS.every(k => !prefs[k]);
