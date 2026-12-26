import type { Request } from 'express';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { visitorOf } from '../../../infrastructure/security/clientIp';
import { countAttempt, secondsToWait } from '../infrastructure/attempts';
import { tooManyAttempts } from './credentials';

/**
 * Call right before an account is made. Each one costs a password hash, a row
 * and a mail, so a script that keeps making them has to wait longer every time.
 * Refused forms (a typo, a taken address) are not counted here.
 */
export const allowNewAccount = async (req: Request): Promise<void> => {
  const visitor = visitorOf(req);
  const wait = await secondsToWait('account.create', visitor);
  if (wait > 0) throw tooManyAttempts(wait);
  const started = await countAttempt('account.create', visitor);
  if (started > 0) recordSecurityEvent({ type: 'rate_limit.reached', req, details: { rule: 'account.create', waitSeconds: started } });
};
