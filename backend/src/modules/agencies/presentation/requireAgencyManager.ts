import type { NextFunction, Request, Response } from 'express';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { agencyRoleOf, isManager } from '../../../shared/authorization';

/** Money, exports and handing out leads: owner and agency admins only. Use after `agencyDashboardAuth`. */
export const requireAgencyManager = (req: Request, res: Response, next: NextFunction): void => {
  if (req.agency && req.user && isManager(agencyRoleOf(req.agency, req.user._id))) {
    next();
    return;
  }
  recordSecurityEvent({ type: 'access.denied', req, userId: req.user ? String(req.user._id) : undefined, details: { reason: 'agency_manager' } });
  res.status(403).json({ message: 'Only the agency owner and agency admins can do this', code: 'AGENCY_MANAGER_REQUIRED' });
};
