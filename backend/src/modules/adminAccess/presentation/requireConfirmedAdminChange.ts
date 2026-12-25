import type { NextFunction, Request, Response } from 'express';
import { requireConfirmedChange } from '../../identity';
import { needsConfirmation } from '../domain/changesNeedingConfirmation';

/** Guards the whole admin router: reading is free, a change needs a fresh confirmation. */
export const requireConfirmedAdminChange = (req: Request, res: Response, next: NextFunction): void => {
  if (needsConfirmation(req.method, req.path)) requireConfirmedChange(req, res, next);
  else next();
};
