import crypto from 'crypto';
import { ATTEMPT_POLICIES, waitAfter, type AttemptKind } from '../domain/attemptPolicy';
import AuthAttempt from './models/AuthAttempt';

const keyOf = (kind: AttemptKind, subject: string): string =>
  crypto.createHash('sha256').update(`${kind}\0${subject.trim().toLowerCase()}`).digest('hex');

/** Seconds until the next try is allowed; 0 when it is allowed now. */
export const secondsToWait = async (kind: AttemptKind, subject: string): Promise<number> => {
  const entry = await AuthAttempt.findOne({ key: keyOf(kind, subject), expiresAt: { $gt: new Date() } }).lean();
  const left = (entry?.waitUntil?.getTime() ?? 0) - Date.now();
  return left > 0 ? Math.ceil(left / 1000) : 0;
};

/** Counts a try and answers the wait, in seconds, that starts with it. */
export const countAttempt = async (kind: AttemptKind, subject: string): Promise<number> => {
  const policy = ATTEMPT_POLICIES[kind];
  const key = keyOf(kind, subject);
  const now = Date.now();
  // The database removes expired counters about once a minute; don't build on one that is still there.
  await AuthAttempt.deleteOne({ key, expiresAt: { $lte: new Date(now) } });
  const add = () => AuthAttempt.findOneAndUpdate(
    { key },
    { $inc: { count: 1 }, $set: { expiresAt: new Date(now + policy.forgetAfterMs) } },
    { new: true, upsert: true },
  ).lean();
  // Two first tries at once can both insert; the loser counts on the winner's row.
  const entry = await add().catch((error: { code?: number }) => { if (error.code === 11000) return add(); throw error; });
  const wait = waitAfter(policy, entry?.count ?? 1);
  if (wait > 0) await AuthAttempt.updateOne({ key }, { $max: { waitUntil: new Date(now + wait) } });
  return Math.ceil(wait / 1000);
};

export const forgetAttempts = async (kind: AttemptKind, subject: string): Promise<void> => {
  await AuthAttempt.deleteOne({ key: keyOf(kind, subject) });
};

/** For actions that are limited whether or not they succeed (mails, codes): true when it may go ahead. */
export const takeAttempt = async (kind: AttemptKind, subject: string): Promise<boolean> => {
  if ((await secondsToWait(kind, subject)) > 0) return false;
  await countAttempt(kind, subject);
  return true;
};
