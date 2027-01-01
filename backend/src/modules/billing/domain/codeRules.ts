import { samePlan } from './plan';

/** Who may use a discount code for a plan, beyond the dates and counters every code has. */

export interface CodeFacts { source?: string; createdBy?: unknown; onlyPlan?: string }

export type CodeRefusal = { code: string; message: string };

export const ownershipProblem = (code: CodeFacts, userId?: string, productId?: string): CodeRefusal | null => {
  if (code.source === 'residence') {
    return { code: 'CODE_OTHER_PRODUCT', message: 'This code is not valid for the selected plan' };
  }
  // From the discount game that was removed: a code was issued to the person who played (`createdBy`).
  if (code.source === 'gamification' && userId && String(code.createdBy) !== userId) {
    return { code: 'CODE_OTHER_ACCOUNT', message: 'This code belongs to another account' };
  }
  if (code.onlyPlan && productId && !samePlan(code.onlyPlan, productId)) {
    return { code: 'CODE_OTHER_PRODUCT', message: 'This code is for another plan' };
  }
  return null;
};
