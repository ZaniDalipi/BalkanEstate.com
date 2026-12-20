import type { Request } from 'express';
import { AppError } from '../../../shared/http/coded';
import type { Requester } from '../application/valuationService';

/** Header carrying the one-time owner token of an anonymous valuation. */
export const TOKEN_HEADER = 'x-valuation-token';

export function requester(req: Request): Requester {
  const token = req.get(TOKEN_HEADER);
  return {
    userId: req.user?._id?.toString(),
    accessToken: token && token.length <= 64 ? token : undefined,
    isAdmin: req.user?.role === 'admin' || req.user?.role === 'super_admin',
  };
}

export function currentUser(req: Request): { id: string; role?: string } {
  if (!req.user) throw AppError.unauthorized();
  return { id: req.user._id.toString(), role: req.user.role };
}

export const param = (req: Request, name: string): string => String(req.params[name] ?? '');
