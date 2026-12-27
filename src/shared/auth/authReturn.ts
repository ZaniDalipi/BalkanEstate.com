/**
 * Where to return after signing in, and what the user was about to do.
 *
 * Signing in comes back to the page the sign-in window was opened over (a
 * listing, a photo, the home page), also after Google/Apple, which leave the
 * site and return on /auth/callback. Only when there is no such page (the
 * `/login` entry point) does it end on the last page the user had open, or
 * home. An "intent" (e.g. "follow this residence", "reimagine this photo") lets
 * the page finish the action the user asked for once they are back and signed in.
 * Both expire after 30 minutes and only same-site paths are accepted.
 */

const RETURN_KEY = 'be:authReturn';
const INTENT_KEY = 'be:authIntent';
export const AUTH_RETURN_TTL_MS = 30 * 60 * 1000;

/** Auth pages are never a place to return to. */
const AUTH_PATH = /^\/(?:[a-z]{2}\/)?(?:login|register|auth\/callback|reset-password|verify-email)(?:[/?#]|$)/;

/** A same-site path worth returning to, or null. */
export function safeReturnPath(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 2048) return null;
  if (!/^\/(?![/\\])/.test(raw) || /[\u0000-\u001f]/.test(raw)) return null;
  if (AUTH_PATH.test(raw)) return null;
  return raw;
}

export interface AuthIntent {
  kind: 'follow-residence' | 'reimagine-photo' | 'send-drawing';
  /** What the intent is about (the residence slug, the photo's address). */
  key: string;
  /** What the action still needs (the drawing). Storage can be edited, so whoever takes it checks it. */
  data?: unknown;
}

interface Stored<T> {
  value: T;
  at: number;
}

/** A stored value if it is fresh, else null. */
export function readFresh<T>(raw: string | null, now: number, ttl = AUTH_RETURN_TTL_MS): T | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Stored<T>;
    if (typeof parsed?.at !== 'number' || now - parsed.at > ttl || now < parsed.at) return null;
    return parsed.value ?? null;
  } catch {
    return null;
  }
}

const store = (key: string, value: unknown) => {
  try {
    sessionStorage.setItem(key, JSON.stringify({ value, at: Date.now() }));
  } catch {
    // Private mode or storage off: sign-in still works, it just lands on the default page.
  }
};
const take = <T>(key: string): T | null => {
  try {
    const value = readFresh<T>(sessionStorage.getItem(key), Date.now());
    sessionStorage.removeItem(key);
    return value;
  } catch {
    return null;
  }
};

/** Remember the current page (or `path`) to come back to once signed in. */
export function rememberReturnPath(path = `${window.location.pathname}${window.location.search}`): void {
  const safe = safeReturnPath(path);
  if (safe) store(RETURN_KEY, safe);
}

/**
 * Remember the page the sign-in window opened over. On a sign-in page itself
 * (`/login`) there is nothing to return to, so an older remembered page is
 * dropped rather than reused.
 */
export function rememberSignInOrigin(path = `${window.location.pathname}${window.location.search}`): void {
  if (safeReturnPath(path)) rememberReturnPath(path);
  else forgetReturnPath();
}

/**
 * Where to go once signed in: the remembered page, else the page the user is
 * on, else `fallback`. `null` means stay put — the user is already there, so
 * nothing on the page (an open photo, a half-filled form) is lost.
 */
export function signInDestination(remembered: string | null, current: string, fallback: string): string | null {
  const target = remembered ?? safeReturnPath(current) ?? fallback;
  return target === current ? null : target;
}

/**
 * Where a signed-in user belongs when they reach a sign-in page (`/login`
 * typed by hand, an old link): the last page they had open, else `fallback`.
 * The stored value is checked again, since storage can be edited.
 */
export function signedInLandingPage(lastPage: unknown, fallback: string): string {
  return safeReturnPath(lastPage) ?? fallback;
}

/** The page to go back to after signing in (read once). */
export function takeReturnPath(): string | null {
  return safeReturnPath(take<string>(RETURN_KEY));
}

export function forgetReturnPath(): void {
  try {
    sessionStorage.removeItem(RETURN_KEY);
  } catch {
    // nothing to clear
  }
}

export function rememberIntent(intent: AuthIntent): void {
  store(INTENT_KEY, intent);
}

/** The pending intent, left in place, or null. */
export function peekIntent(): AuthIntent | null {
  try {
    return readFresh<AuthIntent>(sessionStorage.getItem(INTENT_KEY), Date.now());
  } catch {
    return null;
  }
}

/** The pending intent if it is this one, and then it is used up; else null. A different intent is left in place. */
export function takeIntent(kind: AuthIntent['kind'], key: string): AuthIntent | null {
  const intent = peekIntent();
  if (!intent || intent.kind !== kind || intent.key !== key) return null;
  forgetIntent();
  return intent;
}

export function forgetIntent(): void {
  try {
    sessionStorage.removeItem(INTENT_KEY);
  } catch {
    // nothing to clear
  }
}

const PENDING_KEYS = [RETURN_KEY, INTENT_KEY];
const carriedKey = (key: string) => `${key}:carried`;

/**
 * A new account has to confirm its email first, and that link usually opens in
 * another tab, which cannot see this tab's storage. Leaves the page and the
 * action where that tab finds them (see `pickUpAuthReturn`).
 */
export function carryAuthReturn(): void {
  try {
    PENDING_KEYS.forEach((key) => {
      const raw = sessionStorage.getItem(key);
      if (raw) localStorage.setItem(carriedKey(key), raw);
      else localStorage.removeItem(carriedKey(key));
    });
  } catch {
    // Storage off: the confirmed account starts on the home page.
  }
}

/** Takes over what another tab left with `carryAuthReturn`; what this tab remembers itself wins. */
export function pickUpAuthReturn(): void {
  try {
    PENDING_KEYS.forEach((key) => {
      const raw = localStorage.getItem(carriedKey(key));
      if (raw && !sessionStorage.getItem(key)) sessionStorage.setItem(key, raw);
    });
  } catch {
    // Storage off: nothing was carried.
  }
  dropCarriedAuthReturn();
}

function dropCarriedAuthReturn(): void {
  try {
    PENDING_KEYS.forEach((key) => localStorage.removeItem(carriedKey(key)));
  } catch {
    // nothing to clear
  }
}

/** Signing out: nothing of this person's is left to come back to, in any tab. */
export function forgetAuthReturn(): void {
  forgetIntent();
  forgetReturnPath();
  dropCarriedAuthReturn();
}
