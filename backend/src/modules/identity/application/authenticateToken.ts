import User, { type IUser } from '../../../models/User';
import { verifyToken } from '../../../utils/jwt';
import { needsSecondStep } from '../domain/secondStepPolicy';

export type TokenRefusal = 'USER_NOT_FOUND' | 'SESSION_REVOKED' | 'SECOND_STEP_REQUIRED';
export type TokenIdentity =
  | { ok: true; user: IUser; claims: AccessClaims }
  | { ok: false; code: TokenRefusal };

export interface AccessClaims { id: string; sv?: number; mfa?: boolean; fingerprint?: string; exp?: number }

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
  const user = await User.findById(claims.id).select('-password');
  if (!user) return { ok: false, code: 'USER_NOT_FOUND' };
  if (!isCurrentSession(claims, user)) return { ok: false, code: 'SESSION_REVOKED' };
  // Checked here and not per page, so an admin without the second step is nobody anywhere.
  if (needsSecondStep(user) && claims.mfa !== true) return { ok: false, code: 'SECOND_STEP_REQUIRED' };
  return { ok: true, user, claims };
};
