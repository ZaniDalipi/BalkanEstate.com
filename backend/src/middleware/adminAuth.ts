import { Request, Response, NextFunction } from 'express';
import { IUser } from '../modules/users/models';
import { apiLogger } from '../infrastructure/logging/logger';
import { recordSecurityEvent } from '../infrastructure/audit/securityEvents';

// Load allowed IPs from environment variable (comma-separated)
// Example: ADMIN_ALLOWED_IPS=1.2.3.4,5.6.7.8
const getWhitelistedIPs = (): string[] => {
  const defaultIPs = [
    '127.0.0.1', // Localhost for development
    '::1', // IPv6 localhost
    '::ffff:127.0.0.1', // IPv6-mapped IPv4 localhost
  ];

  const envIPs = process.env.ADMIN_ALLOWED_IPS;
  if (envIPs) {
    const customIPs = envIPs.split(',').map(ip => ip.trim()).filter(ip => ip);
    return [...defaultIPs, ...customIPs];
  }

  return defaultIPs;
};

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
 * Middleware to check if request is from whitelisted VPN IP or allowed domain
 */
export const checkVPNAccess = (req: Request, res: Response, next: NextFunction): void => {
  // Skip VPN check if disabled (development only!)
  if (isVPNCheckDisabled()) {
    apiLogger.info('⚠️ VPN check disabled via DISABLE_ADMIN_VPN_CHECK');
    next();
    return;
  }

  // Get client IP address
  const clientIP =
    req.ip ||
    req.headers['x-forwarded-for'] as string ||
    req.headers['x-real-ip'] as string ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    'unknown';

  // Extract IP from potential IPv6-mapped IPv4 format
  const normalizedIP = String(clientIP).replace('::ffff:', '');

  // Get request host/domain
  const host = (req.headers.host || '').toLowerCase().split(':')[0];

  // Admin access attempt

  // Check if domain is allowed
  const allowedDomains = getAllowedDomains();
  const isDomainAllowed = allowedDomains.length > 0 && allowedDomains.includes(host);

  if (isDomainAllowed) {
    apiLogger.info(`✅ Domain verified: ${host}`);
    next();
    return;
  }

  // Check if IP is whitelisted
  const whitelistedIPs = getWhitelistedIPs();
  const isIPWhitelisted = whitelistedIPs.some(allowedIP => {
    return clientIP === allowedIP || normalizedIP === allowedIP;
  });

  if (!isIPWhitelisted) {
    apiLogger.error(`❌ Unauthorized admin access attempt from IP: ${normalizedIP}`);
    res.status(403).json({
      message: 'Access denied. Admin panel requires VPN connection or authorized domain.',
      error: 'ACCESS_DENIED',
    });
    return;
  }

  apiLogger.info(`✅ VPN IP verified: ${clientIP}`);
  next();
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
 * Combined middleware: VPN + Admin role check
 */
export const requireAdminAccess = [checkVPNAccess, checkAdminRole];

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
    ips: getWhitelistedIPs(),
    domains: getAllowedDomains(),
    vpnCheckDisabled: isVPNCheckDisabled(),
  };
};
