import mongoose, { Schema, type Document } from 'mongoose';
import { LIMITS, type LimitName } from '../../domain/limits';

export const REQUEST_STATUSES = ['open', 'granted', 'declined'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/** Somebody asks the team for more of one limit, and what the team answered. */
export interface ILimitRequest extends Document<mongoose.Types.ObjectId> {
  userId: mongoose.Types.ObjectId;
  name: LimitName;
  /** Set when it is for what an agency shares. */
  agencyId?: mongoose.Types.ObjectId;
  wanted?: number;
  message?: string;
  status: RequestStatus;
  granted?: number;
  reason?: string;
  decidedAt?: Date;
  decidedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
}

const limitRequestSchema = new Schema<ILimitRequest>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, enum: LIMITS, required: true },
  agencyId: { type: Schema.Types.ObjectId, ref: 'Agency' },
  wanted: { type: Number, min: 1 },
  message: { type: String, maxlength: 1_000 },
  status: { type: String, enum: REQUEST_STATUSES, default: 'open' },
  granted: Number,
  reason: String,
  decidedAt: Date,
  decidedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// One open request for each limit, also when it is sent twice at the same moment
limitRequestSchema.index({ userId: 1, name: 1 }, { unique: true, partialFilterExpression: { status: 'open' } });
limitRequestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model<ILimitRequest>('LimitRequest', limitRequestSchema);
