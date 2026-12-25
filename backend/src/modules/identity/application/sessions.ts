import crypto from 'crypto';
import type { Request } from 'express';
import { REFRESH_TOKEN_EXPIRES_IN } from '../../../config/authConstants';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { clientIpOf } from '../../../infrastructure/security/clientIp';
import { disconnectUser } from '../../../infrastructure/realtime/rooms';
import User, { type IUser } from '../../../models/User';
import { ROLES_WITH_SECOND_STEP } from '../domain/secondStepPolicy';
import { generateAccessToken, generateRefreshToken, getTokenExpirationDate, verifyRefreshToken } from '../../../utils/jwt';

/**
 * Sessions: one refresh token per device, stored as a hash and exchanged for a
 * new one on every use. Every step is a single database operation, so two
 * requests at once cannot both win or overwrite each other.
 */

const MAX_SESSIONS = 10;
const MAX_REMEMBERED_USED_TOKENS = 100;
/** Two tabs, or a retry after a lost answer, may send the same token within this time. */
const REPEAT_GRACE_MS = 60_000;

export interface TokenPair { accessToken: string; refreshToken: string }
export interface DeviceInfo { userAgent?: string; ipAddress?: string }

const hashOf = (token: string): string => crypto.createHash('sha256').update(token).digest('hex');

export const deviceOf = (req: Request): DeviceInfo => ({
  userAgent: req.headers['user-agent']?.slice(0, 300),
  ipAddress: clientIpOf(req),
});

/** Null when the account is gone, or needs a second step that this sign-in did not have. */
const issue = async (userId: string, device: DeviceInfo | undefined, family: string, secondStep: boolean): Promise<TokenPair | null> => {
  const refreshToken = generateRefreshToken(userId, family, secondStep);
  const user = await User.findOneAndUpdate(
    { _id: userId, ...(secondStep ? {} : { role: { $nin: ROLES_WITH_SECOND_STEP } }) },
    {
      $push: {
        refreshTokens: {
          $each: [{
            token: hashOf(refreshToken),
            family,
            createdAt: new Date(),
            expiresAt: getTokenExpirationDate(REFRESH_TOKEN_EXPIRES_IN),
            deviceInfo: device?.userAgent,
            ipAddress: device?.ipAddress,
          }],
          $slice: -MAX_SESSIONS,
        },
      },
    },
    { new: true, projection: { sessionVersion: 1 } },
  );
  return user && { accessToken: generateAccessToken(userId, user.sessionVersion, secondStep), refreshToken };
};

/** A new sign-in. Use `openSession` after a first step: it knows who needs a second one. */
export const startSession = async (user: IUser, device?: DeviceInfo, { secondStep = false } = {}): Promise<TokenPair> => {
  if (user.isModified()) await user.save();
  const tokens = await issue(String(user._id), device, crypto.randomUUID(), secondStep);
  if (!tokens) throw new Error('No session: the account is gone or needs a second step');
  return tokens;
};

/**
 * Exchanges a refresh token. A token that was already exchanged a while ago
 * was copied by somebody: that sign-in ends on every device holding it. The
 * account's other sign-ins renew themselves and stay.
 */
export const continueSession = async (refreshToken: string, device?: DeviceInfo): Promise<TokenPair | null> => {
  let claims;
  try {
    claims = verifyRefreshToken(refreshToken);
  } catch {
    return null;
  }
  const token = hashOf(refreshToken);
  const family = claims.family ?? token;
  const secondStep = claims.mfa === true;
  const now = new Date();

  const exchanged = await User.updateOne(
    { _id: claims.id, refreshTokens: { $elemMatch: { token, expiresAt: { $gt: now } } } },
    {
      $pull: { refreshTokens: { token } },
      $push: { usedRefreshTokens: { $each: [{ token, family, usedAt: now }], $slice: -MAX_REMEMBERED_USED_TOKENS } },
    },
  );
  if (exchanged.modifiedCount === 1) return issue(claims.id, device, family, secondStep);

  const seen = await User.findOne({ _id: claims.id, 'usedRefreshTokens.token': token }).select('usedRefreshTokens').lean();
  const used = seen?.usedRefreshTokens?.find((entry) => entry.token === token);
  if (!used) return null;
  if (now.getTime() - used.usedAt.getTime() <= REPEAT_GRACE_MS) return issue(claims.id, device, family, secondStep);

  const ended = await User.updateOne(
    { _id: claims.id, 'refreshTokens.family': family },
    { $pull: { refreshTokens: { family } }, $inc: { sessionVersion: 1 } },
  );
  recordSecurityEvent({ type: 'auth.token_reuse', userId: claims.id, details: { sessionEnded: ended.modifiedCount === 1 } });
  return null;
};

/** Signs out one device. */
export const endSession = async (userId: string, refreshToken: string): Promise<void> => {
  await User.updateOne({ _id: userId }, { $pull: { refreshTokens: { token: hashOf(refreshToken) } } });
};

/** Signs out every device, at once: access tokens that are still running stop counting too. */
export const endAllSessions = async (userId: string, reason: string): Promise<void> => {
  await User.updateOne({ _id: userId }, { $set: { refreshTokens: [], usedRefreshTokens: [] }, $inc: { sessionVersion: 1 } });
  disconnectUser(userId);
  recordSecurityEvent({ type: 'auth.sessions_revoked', userId, details: { reason } });
};

/** "192.0.***.***": enough to recognise one's own device. */
export const maskIp = (ip?: string): string => {
  if (!ip) return 'unknown';
  const v4 = ip.replace('::ffff:', '').split('.');
  if (v4.length === 4) return `${v4[0]}.${v4[1]}.***.***`;
  const v6 = ip.split(':');
  return v6.length > 2 ? `${v6[0]}:${v6[1]}:***` : '***';
};

export const listSessions = async (userId: string) => {
  const user = await User.findById(userId).select('refreshTokens').lean();
  const now = new Date();
  return (user?.refreshTokens ?? []).filter((session) => session.expiresAt > now).map((session) => ({
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
    deviceInfo: session.deviceInfo,
    ipAddress: maskIp(session.ipAddress),
  }));
};

/** Housekeeping: drops refresh tokens that ran out. */
export const removeExpiredSessions = async (): Promise<number> => {
  const now = new Date();
  const result = await User.updateMany({ 'refreshTokens.expiresAt': { $lt: now } }, { $pull: { refreshTokens: { expiresAt: { $lt: now } } } });
  return result.modifiedCount;
};
