/** The agency's prefix and eight letters or digits, as the server checks it too. */
const CODE = /^[A-Z0-9]{2,6}-[A-Z0-9]{8}$/;

export type AgentCode = { ok: true; value: string } | { ok: false; error: 'empty' | 'format' };

export const readAgentCode = (raw: string): AgentCode => {
  const value = raw.trim().toUpperCase();
  if (!value) return { ok: false, error: 'empty' };
  return CODE.test(value) ? { ok: true, value } : { ok: false, error: 'format' };
};

/** The server's refusals that have a text of their own here. */
export const CODE_ERRORS = ['COUPON_ALREADY_USED', 'COUPON_EXPIRED', 'INVALID_COUPON', 'NO_SEAT', 'AGENCY_SUBSCRIPTION_INACTIVE'] as const;
export type CodeError = 'empty' | 'format' | 'other' | typeof CODE_ERRORS[number];

export const codeErrorFrom = (error: unknown): CodeError => {
  const code = error && typeof error === 'object' ? (error as { code?: unknown }).code : undefined;
  return CODE_ERRORS.find((one) => one === code) ?? 'other';
};
