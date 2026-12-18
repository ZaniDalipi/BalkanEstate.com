import mongoose, { Schema, type Document, type Types } from 'mongoose';

/**
 * Voluntary enrolment in the seller-referral programme, separate from any
 * subscription. Nobody is enrolled automatically, Founding Partners included.
 */
export interface IReferralParticipant extends Document {
  _id: Types.ObjectId;
  agentId: Types.ObjectId;
  userId: Types.ObjectId;
  agencyId?: Types.ObjectId;
  agreementVersion: string;
  acceptedAt: Date;
  acceptedAttributionTerms: boolean;
  status: 'pending' | 'approved' | 'suspended' | 'opted_out';
  capacity: number;
  countryCodes: string[];
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  statusReason?: string;
}

const schema = new Schema<IReferralParticipant>(
  {
    agentId: { type: Schema.Types.ObjectId, ref: 'Agent', required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    agencyId: { type: Schema.Types.ObjectId, ref: 'Agency', index: true },
    agreementVersion: { type: String, required: true },
    acceptedAt: { type: Date, required: true },
    acceptedAttributionTerms: { type: Boolean, required: true },
    status: { type: String, enum: ['pending', 'approved', 'suspended', 'opted_out'], default: 'pending', index: true },
    capacity: { type: Number, default: 10, min: 0, max: 200 },
    countryCodes: { type: [String], default: [] },
    reviewedBy: Schema.Types.ObjectId,
    reviewedAt: Date,
    statusReason: { type: String, maxlength: 500 },
  },
  { timestamps: true, collection: 'referral_participants' },
);

export default mongoose.models.ReferralParticipant as mongoose.Model<IReferralParticipant>
  ?? mongoose.model<IReferralParticipant>('ReferralParticipant', schema);
