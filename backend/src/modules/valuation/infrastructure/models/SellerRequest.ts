import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { ConsentRecord } from '../../domain/consent';

/**
 * A seller's request for a consultation: who they are, what they allowed to
 * be shared and with whom. Contact fields are encrypted at rest; the dedupe
 * hash lets repeat submissions be caught without decrypting anything.
 */
export interface ISellerRequest extends Document {
  _id: Types.ObjectId;
  valuationId: Types.ObjectId;
  sellerUserId: Types.ObjectId;
  contactEnc: string;
  contactMethod: string;
  contactTime: string;
  preferredLanguage: string;
  timeframe: string;
  messageEnc?: string;
  selectedAgentIds: Types.ObjectId[];
  consent: ConsentRecord;
  emailVerified: boolean;
  phoneVerified: boolean;
  status: 'open' | 'withdrawn' | 'closed';
  withdrawnAt?: Date;
  dedupeHash: string;
  idempotencyKey: string;
  createdAt: Date;
}

const schema = new Schema<ISellerRequest>(
  {
    valuationId: { type: Schema.Types.ObjectId, required: true, index: true },
    sellerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contactEnc: { type: String, required: true, select: false },
    contactMethod: { type: String, required: true },
    contactTime: { type: String, required: true },
    preferredLanguage: { type: String, required: true },
    timeframe: { type: String, required: true },
    messageEnc: { type: String, select: false },
    selectedAgentIds: { type: [Schema.Types.ObjectId], required: true },
    consent: { type: Schema.Types.Mixed, required: true },
    emailVerified: { type: Boolean, required: true },
    phoneVerified: { type: Boolean, default: false },
    status: { type: String, enum: ['open', 'withdrawn', 'closed'], default: 'open', index: true },
    withdrawnAt: Date,
    dedupeHash: { type: String, required: true },
    idempotencyKey: { type: String, required: true },
  },
  { timestamps: true, collection: 'seller_requests' },
);
schema.index({ sellerUserId: 1, idempotencyKey: 1 }, { unique: true, name: 'seller_request_idempotency' });
schema.index({ dedupeHash: 1, status: 1 });

export default mongoose.models.SellerRequest as mongoose.Model<ISellerRequest>
  ?? mongoose.model<ISellerRequest>('SellerRequest', schema);
