import type { NextFunction, Request, Response } from 'express';
import { handle } from '../../../shared/http';
import { isChangeConfirmed, confirmChange } from '../application/changeConfirmation';
import { adminAccountOf } from './adminAccount';

/** Also in the list of allowed headers in middleware/security/cors.ts. */
const HEADER = 'x-change-confirmation';

/** POST /auth/confirm-change { password } or { code } */
export const confirmChangeHandler = handle(async (req: Request, res: Response) => {
  const user = await adminAccountOf(req);
  const { password, code } = req.body ?? {};
  res.set('Cache-Control', 'no-store').json(await confirmChange(user, { password, code }, req));
}, 'Error confirming the change');

/** For every change an admin makes. Use after `protect` and the permission. */
export const requireConfirmedChange = (req: Request, res: Response, next: NextFunction): void => {
  if (req.user && isChangeConfirmed(req.user, req.headers[HEADER])) {
    next();
    return;
  }
  res.status(403).json({ message: 'Please confirm that it is you first', code: 'CONFIRMATION_REQUIRED' });
};
