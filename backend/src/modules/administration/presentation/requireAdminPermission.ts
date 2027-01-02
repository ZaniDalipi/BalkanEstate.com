import type { NextFunction, Request, Response } from 'express';
import { hasPermission } from '../../../shared/authorization';
import { refuse } from '../../../middleware/requirePermission';
import { permissionForAdminPath } from '../domain/adminRoutePermissions';

/** Guards the whole admin router. Use after `protect`. Refuses what no rule allows. */
export const requireAdminPermission = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required', error: 'NOT_AUTHENTICATED' });
    return;
  }
  const permission = permissionForAdminPath(req.method, req.path);
  if (!permission || !hasPermission(req.user.role, permission)) {
    refuse(req, res, permission ?? 'none');
    return;
  }
  next();
};
