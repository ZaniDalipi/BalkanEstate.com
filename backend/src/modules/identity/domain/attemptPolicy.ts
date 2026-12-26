/**
 * How often a secret may be tried. After the free tries every further failure
 * waits longer. Counters live in the database, so they hold across servers and
 * restarts, and they count unknown accounts too: an answer never tells whether
 * an account exists.
 */

const MINUTE = 60_000;
/** For passwords and codes a person types: a slip costs a minute, going on costs more each time. */
const GROWING_WAITS = [MINUTE, 5 * MINUTE, 10 * MINUTE, 15 * MINUTE, 30 * MINUTE, 45 * MINUTE];

export interface AttemptPolicy {
  /** The first wait starts with this many failures. */
  free: number;
  /** Waits after that, one per further try; the last one repeats. */
  waitsMs: readonly number[];
  /** Forgotten this long after the last try. */
  forgetAfterMs: number;
}

export const ATTEMPT_POLICIES = {
  /** One account from one address: somebody who forgot their password, or a guesser. */
  'login.source': { free: 6, waitsMs: GROWING_WAITS, forgetAfterMs: 120 * MINUTE },
  /** One account from everywhere: a spread-out guesser. High, so a stranger cannot lock somebody out easily. */
  'login.account': { free: 50, waitsMs: [5 * MINUTE, 15 * MINUTE, 30 * MINUTE], forgetAfterMs: 60 * MINUTE },
  /**
   * The signed-in user's own password, asked again before something sensitive.
   * The website repeats a request once after a 401, so 12 here are 6 for a person.
   */
  'password.confirm': { free: 12, waitsMs: GROWING_WAITS, forgetAfterMs: 120 * MINUTE },
  /** The password of an admin right before a change. Its refusal is no 401, so nothing is repeated. */
  'change.confirm': { free: 6, waitsMs: GROWING_WAITS, forgetAfterMs: 120 * MINUTE },
  /** Codes of an authenticator app and recovery codes, for one admin account. */
  'second_step.code': { free: 6, waitsMs: GROWING_WAITS, forgetAfterMs: 120 * MINUTE },
  /** New accounts from one visitor. Enough for an office that signs up together; a script soon waits 45 minutes for each. */
  'account.create': { free: 10, waitsMs: GROWING_WAITS, forgetAfterMs: 120 * MINUTE },
  /** Mails to one address. */
  'mail.password_reset': { free: 1, waitsMs: [MINUTE, 5 * MINUTE, 15 * MINUTE, 60 * MINUTE], forgetAfterMs: 120 * MINUTE },
  'mail.verification': { free: 1, waitsMs: [2 * MINUTE, 5 * MINUTE, 15 * MINUTE, 60 * MINUTE], forgetAfterMs: 120 * MINUTE },
  /** Address changes of one account; each one also tells whether an address is taken. */
  'email.change': { free: 5, waitsMs: [15 * MINUTE, 60 * MINUTE], forgetAfterMs: 24 * 60 * MINUTE },
  /** Agency invitation codes tried by one account. */
  'agency.code': { free: 10, waitsMs: [MINUTE, 5 * MINUTE, 15 * MINUTE, 60 * MINUTE], forgetAfterMs: 120 * MINUTE },
  /** Discount and promotion codes tried by one account. The pages check a code before and while it is used, so more are free. */
  'promo.code': { free: 30, waitsMs: [MINUTE, 5 * MINUTE, 15 * MINUTE], forgetAfterMs: 60 * MINUTE },
} as const satisfies Record<string, AttemptPolicy>;

export type AttemptKind = keyof typeof ATTEMPT_POLICIES;

/** The wait that starts with the `count`-th try; 0 while tries are free. */
export const waitAfter = ({ free, waitsMs }: AttemptPolicy, count: number): number =>
  count < free ? 0 : waitsMs[Math.min(count - free, waitsMs.length - 1)];
