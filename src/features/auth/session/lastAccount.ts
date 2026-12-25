/** Which account used this browser last (its id only), to notice when another one signs in. */
const KEY = 'be:last-account';

export const readLastAccount = (): string | null => {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export const writeLastAccount = (accountId: string | null): void => {
  try {
    if (accountId) window.localStorage.setItem(KEY, accountId);
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage is off: a switch is then only noticed within one visit.
  }
};
