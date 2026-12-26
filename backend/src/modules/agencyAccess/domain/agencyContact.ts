import { email as emailReader } from '../../../shared/validation';
import { internationalPhone } from '../../identity';

export interface AgencyContactProblem { field: 'name' | 'email' | 'phone'; message: string }

/**
 * What is wrong with the name, email or phone number an agency is changed to.
 * One that stays as it is passes, so that an agency from before these rules can
 * still change everything else.
 */
export function agencyContactProblem(
  body: { name?: unknown; email?: unknown; phone?: unknown },
  current: { name?: string; email?: string; phone?: string },
): AgencyContactProblem | null {
  const changed = (field: 'name' | 'email' | 'phone') => body[field] !== undefined && body[field] !== current[field];
  if (changed('name') && (typeof body.name !== 'string' || body.name.trim().length < 2)) return { field: 'name', message: 'Agency name must have at least 2 characters' };
  if (changed('email') && !emailReader()(body.email).ok) return { field: 'email', message: 'Enter a valid email address' };
  if (changed('phone')) {
    const phone = internationalPhone(body.phone);
    if (phone.ok === false) return { field: 'phone', message: `Phone number ${phone.reason}` };
  }
  return null;
}
