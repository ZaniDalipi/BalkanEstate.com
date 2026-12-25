import type { Request } from 'express';
import mongoose from 'mongoose';
import ActivityLog, { type ActivityCategory, type ActivitySeverity } from '../../models/ActivityLog';
import { createLogger } from '../../utils/logger';
import { clientIpOf } from '../security/clientIp';
import { redact } from '../security/redaction';

/**
 * The security event log: one structured line per event, and a row in the
 * activity log that admins read. An event carries ids, never an email address,
 * a password, a code, a key, a payment credential or the text of a message.
 */

interface EventKind { category: ActivityCategory; severity: ActivitySeverity }

export const SECURITY_EVENTS = {
  'auth.login_failed': { category: 'security', severity: 'warning' },
  'auth.account_locked': { category: 'security', severity: 'warning' },
  'auth.token_reuse': { category: 'security', severity: 'critical' },
  'auth.password_changed': { category: 'auth', severity: 'info' },
  'auth.password_reset_requested': { category: 'auth', severity: 'info' },
  'auth.password_reset_completed': { category: 'auth', severity: 'warning' },
  'auth.email_changed': { category: 'auth', severity: 'warning' },
  'auth.unconfirmed_account_claimed': { category: 'security', severity: 'warning' },
  'auth.sessions_revoked': { category: 'auth', severity: 'info' },
  'auth.second_step_failed': { category: 'security', severity: 'warning' },
  'auth.second_step_enabled': { category: 'auth', severity: 'warning' },
  'auth.second_step_removed': { category: 'security', severity: 'warning' },
  'auth.recovery_code_used': { category: 'security', severity: 'warning' },
  'auth.recovery_codes_renewed': { category: 'auth', severity: 'info' },
  'access.denied': { category: 'security', severity: 'warning' },
  'admin.action': { category: 'admin', severity: 'info' },
  'admin.role_changed': { category: 'admin', severity: 'warning' },
  'payment.state_changed': { category: 'subscription', severity: 'info' },
  'payment.rejected': { category: 'subscription', severity: 'critical' },
  'promo.redeemed': { category: 'subscription', severity: 'info' },
  'promo.refused': { category: 'subscription', severity: 'warning' },
  'ai.quota_reached': { category: 'security', severity: 'warning' },
  'upload.rejected': { category: 'security', severity: 'warning' },
  'rate_limit.reached': { category: 'security', severity: 'warning' },
} as const satisfies Record<string, EventKind>;

export type SecurityEventType = keyof typeof SECURITY_EVENTS;

export interface SecurityEvent {
  type: SecurityEventType;
  /** Whose account it concerns, or who acted. */
  userId?: string;
  req?: Request;
  /** Small facts: ids, counts, reasons. Redacted before they are written. */
  details?: Record<string, string | number | boolean | string[] | undefined>;
}

const eventLogger = createLogger('SecurityEvent');

/** The same event from the same place is stored once a minute at most, so a flood cannot fill the database. */
const REPEAT_WINDOW_MS = 60_000;
const recentlyStored = new Map<string, number>();
const isRepeat = (key: string, now: number): boolean => {
  if (recentlyStored.size > 5_000) recentlyStored.clear();
  const last = recentlyStored.get(key);
  if (last !== undefined && now - last < REPEAT_WINDOW_MS) return true;
  recentlyStored.set(key, now);
  return false;
};
const FLOODABLE = new Set<SecurityEventType>(['rate_limit.reached', 'access.denied', 'ai.quota_reached', 'upload.rejected']);

export const describeEvent = ({ type, userId, req, details }: SecurityEvent) => ({
  event: type,
  requestId: req?.headers?.['x-request-id'],
  userId,
  method: req?.method,
  // The path without its query: a query can hold a token.
  path: req ? (req.originalUrl ?? req.url ?? '').split('?')[0] : undefined,
  ip: req ? clientIpOf(req) : undefined,
  details: redact(details ?? {}) as Record<string, unknown>,
});

/** Records an event. Never throws and never makes the request wait. */
export const recordSecurityEvent = (event: SecurityEvent): void => {
  const { category, severity } = SECURITY_EVENTS[event.type];
  const line = describeEvent(event);
  eventLogger[severity === 'info' ? 'info' : 'warn'](JSON.stringify(line));

  if (mongoose.connection.readyState !== 1) return;
  if (FLOODABLE.has(event.type) && isRepeat(`${event.type}:${event.userId ?? line.ip}:${line.path}`, Date.now())) return;
  ActivityLog.create({
    category,
    severity,
    action: event.type,
    userId: event.userId && mongoose.isValidObjectId(event.userId) ? event.userId : undefined,
    metadata: { ...line.details, requestId: line.requestId, method: line.method, path: line.path },
    ipAddress: line.ip,
    userAgent: event.req?.headers?.['user-agent'],
  }).catch((error: unknown) => eventLogger.error('Could not store a security event', error));
};
