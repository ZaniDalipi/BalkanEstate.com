/**
 * What the website remembers in this browser that says something about a person:
 * their searches, the homes they looked at, their estimates, their budget. It is
 * wiped when they sign out, so the next person at this computer does not see it.
 *
 * Not here on purpose: language, cookie choices and other settings, and unfinished
 * listings, which are stored per account and expire by themselves.
 */
const LOCAL_KEYS = [
  'balkanestate:recent-searches',
  'balkan_recently_viewed',
  'be:valuation-history:v1',
  'balkan_estate_financing_scenario',
  'balkanestate.openHouseRsvps',
  'savedMeasurements',
];
const SESSION_KEYS = ['be:valuation-v2-tokens', 'be:mapViews', 'be:lastPage'];

const removeAll = (storage: () => Storage, keys: string[]): void => {
  try {
    keys.forEach((key) => storage().removeItem(key));
  } catch {
    // Storage is off (private mode): nothing was kept either.
  }
};

export const clearDeviceTraces = (): void => {
  removeAll(() => window.localStorage, LOCAL_KEYS);
  removeAll(() => window.sessionStorage, SESSION_KEYS);
};
