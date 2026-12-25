import type { Request } from 'express';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { accountOf } from '../application/credentials';
import { needsSecondStep } from '../domain/secondStepPolicy';

/** The signed-in admin; anybody else is refused. */
export const adminAccountOf = async (req: Request): Promise<IUser> => {
  const user = await accountOf(req);
  if (!needsSecondStep(user)) throw AppError.forbidden('NOT_AN_ADMIN', 'Two-step sign-in is for admin accounts');
  return user;
};
