import type { TokenIdentity } from '../../modules/identity';

/**
 * Who an access token belongs to. The identity module owns the rule; the request
 * middleware only asks. The composition root (and the test setup) hands it over,
 * because middleware may not import a module.
 */
export type AuthenticateToken = (token: string) => Promise<TokenIdentity>;

// Kept on the process, not in this file, so a second copy of the file (a test's isolated modules) sees it too.
const KEY = Symbol.for('balkan-estate.accountAuthenticator');
const slot = globalThis as typeof globalThis & { [KEY]?: AuthenticateToken };

export const setAccountAuthenticator = (fn: AuthenticateToken): void => {
  slot[KEY] = fn;
};

export const authenticateAccount = (token: string): Promise<TokenIdentity> => {
  const authenticate = slot[KEY];
  if (!authenticate) throw new Error('No account authenticator: call setAccountAuthenticator at start-up');
  return authenticate(token);
};
