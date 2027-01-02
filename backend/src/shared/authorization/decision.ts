import { AppError } from '../http/coded';

/**
 * The answer of an authorization rule. Rules are pure and live in the module
 * that owns the thing; `enforce` turns their answer into the HTTP one.
 */
export type Decision =
  | { allowed: true }
  /** `hidden`: the caller may not even learn that it exists, so the answer is 404. */
  | { allowed: false; reason: string; hidden: boolean };

export const allow: Decision = { allowed: true };
export const deny = (reason: string): Decision => ({ allowed: false, reason, hidden: false });
export const denyHidden = (reason: string): Decision => ({ allowed: false, reason, hidden: true });

export const enforce = (decision: Decision, notFoundMessage = 'Not found'): void => {
  if (decision.allowed) return;
  throw decision.hidden ? AppError.notFound(notFoundMessage) : AppError.forbidden('FORBIDDEN', decision.reason);
};
