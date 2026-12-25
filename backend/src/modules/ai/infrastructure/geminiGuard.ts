import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { apiLogger } from '../../../utils/logger';
import { accountDailyCalls, AiDailyLimitError, dailyCalls, usageDay, type GeminiKind } from '../domain/dailyLimit';
import AiDailyUse from './models/AiDailyUse';

const SITE = 'site';
const isDuplicate = (error: unknown): boolean => (error as { code?: number } | null)?.code === 11000;

/** Check and count in one database step, so calls made at the same moment can't share the last one. */
const takeCall = async (kind: GeminiKind, account: string, limit: number): Promise<boolean> => {
  const row = { day: usageDay(new Date()), kind, account };
  const take = () => AiDailyUse.updateOne({ ...row, calls: { $lt: limit } }, { $inc: { calls: 1 } }, { upsert: true });
  if (limit <= 0) return false;
  try {
    await take();
    return true;
  } catch (error) {
    if (!isDuplicate(error)) throw error;
  }
  // The row exists: it is full, or another call made it a moment ago.
  return (await AiDailyUse.updateOne({ ...row, calls: { $lt: limit } }, { $inc: { calls: 1 } })).modifiedCount === 1;
};

/** Count one call, or throw when the account or the site has none left today. */
export const takeGeminiCall = async (kind: GeminiKind, account: string): Promise<void> => {
  const site = dailyCalls(kind);
  const refuse = (scope: 'site' | 'account'): never => {
    recordSecurityEvent({ type: 'ai.quota_reached', details: { kind, scope } });
    throw new AiDailyLimitError(scope, kind);
  };
  if (account !== SITE && !(await takeCall(kind, account, accountDailyCalls(site)))) refuse('account');
  if (!(await takeCall(kind, SITE, site))) refuse('site');
};

export const recordTokens = async (kind: GeminiKind, tokens: number): Promise<void> => {
  try {
    await AiDailyUse.updateOne({ day: usageDay(new Date()), kind, account: SITE }, { $inc: { tokens } });
  } catch (error) {
    apiLogger.warn(`Google AI tokens were not saved: ${error instanceof Error ? error.message : String(error)}`);
  }
};
