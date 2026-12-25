import type { Request, Response } from 'express';
import User, { type IUser } from '../../../models/User';
import { activityLogger } from '../../../services/activityLogger';
import { enforce } from '../../../shared/authorization';
import { AppError, handle } from '../../../shared/http';
import { objectId, readFields } from '../../../shared/validation';
import { clearRefreshTokenCookie, setRefreshTokenCookie } from '../../../utils/cookieUtils';
import { accountOf } from '../application/credentials';
import { finishEnrolment, passSecondStep, removeSecondFactor, renewRecoveryCodes, secondFactorStatus, startEnrolment } from '../application/secondFactor';
import { accountOfTicket } from '../application/secondStepTicket';
import { deviceOf, startSession } from '../application/sessions';
import { addToSignInHistory } from '../application/signInHistory';
import { mayResetSecondStep, needsSecondStep } from '../domain/secondStepPolicy';
import { signedInUser } from './signedInUser';

const signIn = async (user: IUser, req: Request, res: Response) => {
  addToSignInHistory(user, req);
  const tokens = await startSession(user, deviceOf(req), { secondStep: true });
  setRefreshTokenCookie(res, tokens.refreshToken);
  activityLogger.logLogin(String(user._id), user.email, req);
  return { accessToken: tokens.accessToken, user: signedInUser(user) };
};

/** POST /auth/two-step/setup { ticket }: the secret for the app. */
export const setupSecondStepHandler = handle(async (req: Request, res: Response) => {
  const { secret, otpauthUrl } = await startEnrolment(await accountOfTicket(req.body?.ticket));
  res.set('Cache-Control', 'no-store').json({ secret, otpauthUrl });
}, 'Error setting up two-step sign-in');

/** POST /auth/two-step/confirm { ticket, code }: connects the app and signs in. */
export const confirmSecondStepHandler = handle(async (req: Request, res: Response) => {
  const user = await accountOfTicket(req.body?.ticket);
  const recoveryCodes = await finishEnrolment(user, req.body?.code, req);
  res.json({ ...(await signIn(user, req, res)), recoveryCodes });
}, 'Error setting up two-step sign-in');

/** POST /auth/two-step/verify { ticket, code }: a code of the app, or a recovery code. */
export const verifySecondStepHandler = handle(async (req: Request, res: Response) => {
  const user = await accountOfTicket(req.body?.ticket);
  await passSecondStep(user, req.body?.code, req);
  res.json(await signIn(user, req, res));
}, 'Error checking the code');

const adminAccountOf = async (req: Request): Promise<IUser> => {
  const user = await accountOf(req);
  if (!needsSecondStep(user)) throw AppError.forbidden('NOT_AN_ADMIN', 'Two-step sign-in is for admin accounts');
  return user;
};

/** GET /auth/two-step */
export const secondStepStatusHandler = handle(async (req: Request, res: Response) => {
  res.json(await secondFactorStatus(String((await adminAccountOf(req))._id)));
}, 'Error reading two-step sign-in');

/** POST /auth/two-step/recovery-codes { code } */
export const renewRecoveryCodesHandler = handle(async (req: Request, res: Response) => {
  res.set('Cache-Control', 'no-store').json({ recoveryCodes: await renewRecoveryCodes(await adminAccountOf(req), req.body?.code, req) });
}, 'Error making recovery codes');

/** POST /auth/two-step/replace { code }: for a new phone. Signs out everywhere. */
export const replaceSecondStepHandler = handle(async (req: Request, res: Response) => {
  const user = await adminAccountOf(req);
  await passSecondStep(user, req.body?.code, req);
  await removeSecondFactor(user, 'replaced', { userId: String(user._id), req });
  clearRefreshTokenCookie(res);
  res.json({ removed: true });
}, 'Error replacing the authenticator app');

const targetOf = async (req: Request): Promise<IUser> => {
  const { id } = readFields(req.params, { id: objectId() });
  const target = await User.findById(id);
  if (!target) throw AppError.notFound('User not found');
  return target;
};

/** GET /admin/users/:id/two-step */
export const userSecondStepHandler = handle(async (req: Request, res: Response) => {
  const actor = await adminAccountOf(req);
  const target = await targetOf(req);
  const { enabled } = await secondFactorStatus(String(target._id));
  const mayReset = mayResetSecondStep({ id: String(actor._id), role: actor.role }, { id: String(target._id), role: target.role }).allowed;
  res.json({ enabled, mayReset: enabled && mayReset });
}, 'Error reading two-step sign-in');

/** POST /admin/users/:id/two-step/reset { code }: `code` is the acting super admin's own. */
export const resetUserSecondStepHandler = handle(async (req: Request, res: Response) => {
  const actor = await adminAccountOf(req);
  const target = await targetOf(req);
  enforce(mayResetSecondStep({ id: String(actor._id), role: actor.role }, { id: String(target._id), role: target.role }));
  await passSecondStep(actor, req.body?.code, req);
  await removeSecondFactor(target, 'reset_by_admin', { userId: String(actor._id), req });
  res.json({ removed: true });
}, 'Error resetting two-step sign-in');
