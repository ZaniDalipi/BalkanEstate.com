import mongoose, { Schema, type Document, type Types } from 'mongoose';

/** Append-only audit trail for referral, billing and admin actions. No contact data. */
export interface IReferralAuditLog extends Document {
  entity: 'referral' | 'seller_request' | 'participant' | 'pricing' | 'market_config' | 'transaction' | 'valuation';
  entityId: string;
  action: string;
  actorUserId?: Types.ObjectId;
  actorRole: string;
  detail?: Record<string, unknown>;
  createdAt: Date;
}

const schema = new Schema<IReferralAuditLog>(
  {
    entity: { type: String, required: true },
    entityId: { type: String, required: true, index: true },
    action: { type: String, required: true },
    actorUserId: Schema.Types.ObjectId,
    actorRole: { type: String, required: true },
    detail: Schema.Types.Mixed,
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'referral_audit_logs' },
);
schema.index({ createdAt: -1 });

export default mongoose.models.ReferralAuditLog as mongoose.Model<IReferralAuditLog>
  ?? mongoose.model<IReferralAuditLog>('ReferralAuditLog', schema);
