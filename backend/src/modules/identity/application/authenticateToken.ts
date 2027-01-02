import type { IUser } from '../../users/models';
import { accounts } from '../infrastructure/accounts';
import { verifyToken } from '../infrastructure/jwt';

export type TokenRefusal = 'USER_NOT_FOUND' | 'SESSION_REVOKED';
export type TokenIdentity =
  | { ok: true; user: IUser; claims: AccessClaims }
  | { ok: false; code: TokenRefusal };

export interface AccessClaims { id: string; sv?: number; fingerprint?: string; exp?: number }

/** False once the account's sessions were ended (new password, logout everywhere, role taken away). */
export const isCurrentSession = (claims: { sv?: number }, user: { sessionVersion?: number }): boolean =>
  (claims.sv ?? 0) === (user.sessionVersion ?? 0);

/**
 * Who an access token belongs to. The only way in for requests and for
 * sockets, so both know the same rules. Throws the jsonwebtoken errors for a
 * token that is forged, expired or a refresh token.
 */
export const authenticateToken = async (token: string): Promise<TokenIdentity> => {
  const claims = verifyToken(token);
  const user = await accounts().findById(claims.id).select('-password');
  if (!user) return { ok: false, code: 'USER_NOT_FOUND' };
  if (!isCurrentSession(claims, user)) return { ok: false, code: 'SESSION_REVOKED' };
  return { ok: true, user, claims };
};
