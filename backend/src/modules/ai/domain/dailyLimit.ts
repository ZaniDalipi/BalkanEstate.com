/** Google AI is limited by calls a day: one site-wide ceiling per kind, and a share of it per account. */
export type GeminiKind = 'text' | 'image';

const DEFAULT_CALLS: Record<GeminiKind, number> = { text: 5_000, image: 500 };
const LIMIT_VARIABLE: Record<GeminiKind, string> = { text: 'GEMINI_DAILY_TEXT_CALLS', image: 'GEMINI_DAILY_IMAGE_CALLS' };
/** No single account may use more than this part of a day's calls. */
const ACCOUNT_SHARE = 0.1;

/** 0 switches the kind off; a missing or unreadable value means the default, never "no limit". */
export const dailyCalls = (kind: GeminiKind, env: NodeJS.ProcessEnv = process.env): number => {
  const raw = env[LIMIT_VARIABLE[kind]]?.trim();
  return raw && /^\d+$/.test(raw) ? Number(raw) : DEFAULT_CALLS[kind];
};

export const accountDailyCalls = (siteCalls: number): number => Math.ceil(siteCalls * ACCOUNT_SHARE);

export const usageDay = (now: Date): string => now.toISOString().slice(0, 10);

export class AiDailyLimitError extends Error {
  constructor(readonly scope: 'site' | 'account', kind: GeminiKind) {
    super(`Daily limit of Google AI ${kind} calls reached (${scope})`);
    this.name = 'AiDailyLimitError';
  }
}
