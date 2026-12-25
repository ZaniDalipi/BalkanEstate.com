import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import PushSubscription from '../../../models/PushSubscription';
import User, { type IUser } from '../../../models/User';
import { notifyAdmins } from '../../../services/adminNotificationService';
import { sendWelcomeEmail } from '../../../services/emailVerificationService';
import { authLogger } from '../../../utils/logger';
import { cleanName } from '../domain/accountFields';
import { endAllSessions } from './sessions';

/** What Google or Apple says about the person who signed in there. */
export interface ExternalProfile {
  provider: 'google' | 'apple';
  id: string;
  email?: string;
  isEmailVerified: boolean;
  name?: string;
  avatarUrl?: string;
}
export type ExternalSignIn = { ok: true; user: IUser } | { ok: false; reason: 'EMAIL_NOT_VERIFIED' };

type Link = Pick<ExternalProfile, 'provider' | 'avatarUrl'> & { providerId: string };

const isGooglePhoto = (url: string): boolean => url.includes('googleusercontent.com');

/**
 * Nobody ever proved that this account's address is theirs, so somebody else
 * may have made it and be waiting. The person who just proved it gets it: the
 * old password, open links, sessions and devices stop working.
 */
const takeOver = async (account: IUser, link: Link): Promise<void> => {
  const userId = String(account._id);
  await User.updateOne({ _id: account._id }, {
    $set: { provider: link.provider, providerId: link.providerId, isEmailVerified: true, ...(link.avatarUrl && !account.avatarUrl ? { avatarUrl: link.avatarUrl } : {}) },
    $unset: { password: 1, resetPasswordToken: 1, resetPasswordExpires: 1, emailVerificationToken: 1, emailVerificationExpires: 1 },
  });
  await endAllSessions(userId, 'address_proved_by_provider');
  await PushSubscription.deleteMany({ userId: account._id });
  recordSecurityEvent({ type: 'auth.unconfirmed_account_claimed', userId, details: { provider: link.provider, hadPassword: Boolean(account.password) } });
};

const register = async (address: string, profile: ExternalProfile, link: Link): Promise<IUser> => {
  const user = await User.create({
    ...link,
    email: address,
    name: cleanName(profile.name ?? '').trim() || 'User',
    isEmailVerified: true,
    role: 'buyer',
    stats: { totalViews: 0, totalSaves: 0, totalInquiries: 0, propertiesSold: 0, totalSalesValue: 0, lastUpdated: new Date() },
  });
  notifyAdmins({ kind: 'user_registered', userId: String(user._id), name: user.name, email: user.email, role: user.role, provider: profile.provider });
  await sendWelcomeEmail(user).catch((error: unknown) => authLogger.error('Sending a welcome mail failed:', error));
  return user;
};

/** The one rule for signing in with Google or Apple: which account it opens, and what may stay on it. */
export const signInWithProvider = async (profile: ExternalProfile): Promise<ExternalSignIn> => {
  const { provider, id: providerId, avatarUrl } = profile;
  const known = await User.findOne({ provider, providerId });
  if (known) {
    if (avatarUrl && avatarUrl !== known.avatarUrl && (!known.avatarUrl || isGooglePhoto(known.avatarUrl))) {
      known.avatarUrl = avatarUrl;
      await known.save();
    }
    return { ok: true, user: known };
  }

  const address = profile.email?.trim().toLowerCase();
  if (!address || !profile.isEmailVerified) return { ok: false, reason: 'EMAIL_NOT_VERIFIED' };
  const link: Link = { provider, providerId, avatarUrl };

  const account = await User.findOne({ email: address });
  if (!account) return { ok: true, user: await register(address, profile, link) };

  if (!account.isEmailVerified) {
    await takeOver(account, link);
    const claimed = await User.findById(account._id);
    if (!claimed) throw new Error('The account is gone');
    return { ok: true, user: claimed };
  }

  account.provider = provider;
  account.providerId = providerId;
  if (avatarUrl && !account.avatarUrl) account.avatarUrl = avatarUrl;
  await account.save();
  return { ok: true, user: account };
};
