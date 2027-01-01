/** The code somebody gets by email for a paid invoice or as a gift. */
export type PlanCode = { ok: true; value: string } | { ok: false; error: 'empty' | 'format' };
export const readPlanCode = (raw: string): PlanCode => {
  const value = raw.trim().toUpperCase();
  if (!value) return { ok: false, error: 'empty' };
  return /^[A-Z0-9_-]{4,40}$/.test(value) ? { ok: true, value } : { ok: false, error: 'format' };
};

export const PLAN_CODE_ERRORS = ['CODE_INVALID', 'CODE_USED_UP', 'CODE_OTHER_ACCOUNT', 'CODE_NEEDS_PLAN', 'CODE_NOT_FULL', 'ALREADY_SUBSCRIBED', 'TOO_MANY_ATTEMPTS'] as const;
export type PlanCodeError = 'empty' | 'format' | 'other' | (typeof PLAN_CODE_ERRORS)[number];
export const planCodeErrorFrom = (error: unknown): PlanCodeError => {
  const code = error && typeof error === 'object' ? (error as { code?: unknown }).code : undefined;
  return PLAN_CODE_ERRORS.find((one) => one === code) ?? 'other';
};

export interface StartedPlan { productName: string; expiresAt: string }
