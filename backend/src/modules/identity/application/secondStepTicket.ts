import User, { type IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { generateSecondStepTicket, verifySecondStepTicket } from '../../../utils/jwt';
import { needsSecondStep } from '../domain/secondStepPolicy';
import { isCurrentSession } from './authenticateToken';

/**
 * Proof that the first step (password, Google, Apple, a mailed link) went
 * well. It is valid for ten minutes, opens the second step and nothing else.
 */
export const ticketFor = (user: IUser): string => generateSecondStepTicket(String(user._id), user.sessionVersion);

export const accountOfTicket = async (ticket: unknown): Promise<IUser> => {
  const expired = new AppError(401, 'SECOND_STEP_EXPIRED', 'Please sign in again');
  if (typeof ticket !== 'string') throw expired;
  let claims;
  try {
    claims = verifySecondStepTicket(ticket);
  } catch {
    throw expired;
  }
  const user = await User.findById(claims.id);
  // A new password, or a role that changed meanwhile, ends a sign-in that was halfway through.
  if (!user || !needsSecondStep(user) || !isCurrentSession(claims, user)) throw expired;
  return user;
};
