import { Request, Response, NextFunction } from 'express';
import { IUser } from '../modules/users/models';
import { apiLogger } from '../infrastructure/logging/logger';
import { isAllowedAddress, parseAddressList } from '../shared/network/adminNetwork';
import { clientIpOf } from '../infrastructure/security/clientIp';
import { recordSecurityEvent } from '../infrastructure/audit/securityEvents';

// Example: ADMIN_ALLOWED_IPS=203.0.113.7,10.8.0.0/16
const getWhitelistedIPs = (): string[] => parseAddressList(process.env.ADMIN_ALLOWED_IPS);

// Load allowed domains from environment variable (comma-separated)
// Example: ADMIN_ALLOWED_DOMAINS=admin.balkanestateai.com
const getAllowedDomains = (): string[] => {
  const envDomains = process.env.ADMIN_ALLOWED_DOMAINS;
  if (envDomains) {
    return envDomains.split(',').map(d => d.trim().toLowerCase()).filter(d => d);
  }
  return [];
};

// Check if VPN/IP check should be skipped (development only)
const isVPNCheckDisabled = (): boolean => {
  // Never allow disabling VPN check in production
  if (process.env.NODE_ENV === 'production') return false;
  return process.env.DISABLE_ADMIN_VPN_CHECK === 'true';
};

// Admin role check
const ADMIN_ROLES = ['admin', 'super_admin'];

/**
 * Lets only the listed addresses through. The Host header is not looked at:
 * the caller writes it, so it proves nothing.
 */
export const checkVPNAccess = (req: Request, res: Response, next: NextFunction): void => {
  if (isVPNCheckDisabled() || isAllowedAddress(clientIpOf(req), getWhitelistedIPs())) {
    next();
    return;
  }
  recordSecurityEvent({ type: 'access.denied', req, details: { reason: 'admin_address' } });
  res.status(403).json({
    message: 'Access denied. The admin panel is not available from this address.',
    error: 'ACCESS_DENIED',
  });
};

/** The address check, for the admin routers: only once it is switched on with ADMIN_IP_CHECK=true. */
export const checkAdminAddress = (req: Request, res: Response, next: NextFunction): void => {
  if (process.env.ADMIN_IP_CHECK === 'true') checkVPNAccess(req, res, next);
  else next();
};

/**
 * Middleware to check if user is admin
 */
export const checkAdminRole = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    res.status(401).json({
      message: 'Authentication required',
      error: 'NOT_AUTHENTICATED',
    });
    return;
  }

  const user = req.user as IUser;

  // Check if user has admin role
  const isAdmin = ADMIN_ROLES.includes(user.role);

  if (!isAdmin) {
    apiLogger.error(`❌ Non-admin user attempted access (role: ${user.role})`);
    res.status(403).json({
      message: 'Access denied. Admin privileges required.',
      error: 'INSUFFICIENT_PERMISSIONS',
    });
    return;
  }

  // Admin access granted
  next();
};

/**
 * Writes an admin action to the audit trail once it is answered: who, what, on
 * which record and with which result. Only the names of the changed fields are
 * kept, never their values.
 */
export const logAdminAction = (action: string) => (req: Request, res: Response, next: NextFunction): void => {
  const fields = req.body && typeof req.body === 'object' ? Object.keys(req.body).slice(0, 40) : [];
  const targets = Object.fromEntries(Object.entries(req.params ?? {}).map(([name, value]) => [`target_${name}`, String(value)]));
  res.once('finish', () => {
    recordSecurityEvent({
      type: 'admin.action',
      req,
      userId: req.user ? String((req.user as IUser)._id) : undefined,
      details: { action, status: res.statusCode, ...targets, ...(fields.length > 0 ? { fields } : {}) },
    });
  });
  next();
};

/**
 * Get current whitelist config (for admin viewing/debugging)
 */
export const getWhitelistConfig = (): { ips: string[]; domains: string[]; vpnCheckDisabled: boolean } => {
  return {
    ips: ['127.0.0.1', '::1', ...getWhitelistedIPs()], // this machine is always allowed
    domains: getAllowedDomains(),
    vpnCheckDisabled: isVPNCheckDisabled(),
  };
};
