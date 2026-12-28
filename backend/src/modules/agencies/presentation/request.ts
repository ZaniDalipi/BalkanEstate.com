import type { Request } from 'express';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { resolveId } from '../../../utils/idObfuscation';

export const callerId = (req: Request): string => String((req.user as IUser)._id);

/** An id as the site's pages have it: encoded in most answers, plain in some. Always read as the plain one. */
export const readId = (value: unknown): string | null => (typeof value === 'string' ? resolveId(value) : null);

export const idFrom = (req: Request, name: string): string => {
  const id = readId(req.params[name]);
  if (!id) throw AppError.badRequest('INVALID_ID', 'This link is not valid.', name);
  return id;
};
