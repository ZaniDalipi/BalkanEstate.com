/** What a signed Paysera message means for an order. The signature is checked before this. */

export interface PayseraNotice {
  projectId: string;
  orderId: string;
  /** 0 not executed · 1 executed · 2 accepted, not executed yet · 3 further information. */
  status: number;
  paidMinor: number;
  paidCurrency: string;
  test: boolean;
  requestId: string;
}

export interface ExpectedPayment { projectId: string; amountMinor: number; currency: string; allowTest: boolean }

export type Verdict =
  | { kind: 'paid' }
  | { kind: 'pending' }
  | { kind: 'failed' }
  | { kind: 'ignored'; reason: string }
  /** Money may have moved, but not as ordered: a person has to look at it. */
  | { kind: 'mismatch'; reason: string };

export const judgeNotice = (notice: PayseraNotice, expected: ExpectedPayment): Verdict => {
  if (!expected.projectId || notice.projectId !== expected.projectId) return { kind: 'ignored', reason: 'other_project' };
  if (notice.test && !expected.allowTest) return { kind: 'ignored', reason: 'test_payment' };
  if (notice.status === 0) return { kind: 'failed' };
  if (notice.status === 2) return { kind: 'pending' };
  if (notice.status !== 1) return { kind: 'ignored', reason: `status_${notice.status}` };
  if (notice.paidCurrency !== expected.currency) return { kind: 'mismatch', reason: 'currency' };
  if (notice.paidMinor !== expected.amountMinor) return { kind: 'mismatch', reason: 'amount' };
  return { kind: 'paid' };
};
