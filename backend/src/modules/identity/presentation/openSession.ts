import type { Request, Response } from 'express';
import type { IUser } from '../../../models/User';
import { setRefreshTokenCookie } from '../../../utils/cookieUtils';
import { secondFactorStatus } from '../application/secondFactor';
import { ticketFor } from '../application/secondStepTicket';
import { deviceOf, startSession } from '../application/sessions';
import { needsSecondStep } from '../domain/secondStepPolicy';

export interface PendingSecondStep {
  /** `setup`: no app is connected yet. */
  mode: 'code' | 'setup';
  ticket: string;
}
export type OpenedSession = { ok: true; accessToken: string } | { ok: false; secondStep: PendingSecondStep };

/**
 * The end of every first step: password, Google, Apple, a mailed link. Most
 * people are signed in now; an admin gets a ticket for the second step.
 */
export const openSession = async (user: IUser, req: Request, res: Response): Promise<OpenedSession> => {
  if (needsSecondStep(user)) {
    const { enabled } = await secondFactorStatus(String(user._id));
    return { ok: false, secondStep: { mode: enabled ? 'code' : 'setup', ticket: ticketFor(user) } };
  }
  const tokens = await startSession(user, deviceOf(req));
  setRefreshTokenCookie(res, tokens.refreshToken);
  return { ok: true, accessToken: tokens.accessToken };
};
