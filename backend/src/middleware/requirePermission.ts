import type { NextFunction, Request, RequestHandler, Response } from 'express';
// Express middleware that checks a permission; the pure rules are in shared/authorization.
import { recordSecurityEvent } from '../infrastructure/audit/securityEvents';
import { hasPermission, type Permission } from '../shared/authorization';

/** Answers like the admin guard always did, so clients see no difference. */
export const refuse = (req: Request, res: Response, permission: string): void => {
  recordSecurityEvent({ type: 'access.denied', req, userId: req.user ? String(req.user._id) : undefined, details: { permission } });
  res.status(403).json({ message: 'Access denied. Admin privileges required.', error: 'INSUFFICIENT_PERMISSIONS' });
};

/** Use after `protect`. */
export const requirePermission = (permission: Permission): RequestHandler => (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required', error: 'NOT_AUTHENTICATED' });
    return;
  }
  if (!hasPermission(req.user.role, permission)) {
    refuse(req, res, permission);
    return;
  }
  next();
};
