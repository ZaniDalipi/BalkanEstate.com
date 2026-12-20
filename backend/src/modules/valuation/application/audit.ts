import type { Types } from 'mongoose';
import ReferralAuditLog, { type IReferralAuditLog } from '../infrastructure/models/ReferralAuditLog';

/** Append an audit entry. Never include contact details in `detail`. */
export async function audit(
  entity: IReferralAuditLog['entity'],
  entityId: string,
  action: string,
  actor: { userId?: Types.ObjectId | string; role: string },
  detail?: Record<string, unknown>,
): Promise<void> {
  await ReferralAuditLog.create({ entity, entityId, action, actorUserId: actor.userId, actorRole: actor.role, detail });
}
