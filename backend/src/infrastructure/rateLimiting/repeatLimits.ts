import type { RequestHandler } from 'express';
import { paceOf } from './actions';
import { limiterFor } from './limiter';
import type { RateRuleName } from './rules';

/**
 * Longest window first: each one also counts what the next one refuses, so a
 * script that does not stop waits a minute, then a quarter, then an hour.
 */
const LIMITS = {
  person: ['writes', 'actionHour', 'actionQuarter', 'actionMinute'],
  quick: ['writes', 'quickMinute'],
  background: [],
} as const satisfies Record<string, readonly RateRuleName[]>;

/** Stops the same change being sent again and again, on every route of the API without the route having to ask for it. */
export const repeatLimits: RequestHandler = (req, res, next) => {
  const pace = paceOf(req);
  const names: readonly RateRuleName[] = pace ? LIMITS[pace] : [];
  const run = (index: number): void => {
    if (index >= names.length) { next(); return; }
    void limiterFor(names[index])(req, res, (error?: unknown) => { if (error) next(error); else run(index + 1); });
  };
  run(0);
};
