import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { ReferralStatus, StatusEvent } from '../../domain/referralLifecycle';
import type { PricingSnapshot } from '../../domain/referralPricing';

/** One professional's copy of a seller request, with its own lifecycle and terms. */
export interface IAgentReferral extends Document {
  _id: Types.ObjectId;
  sellerRequestId: Types.ObjectId;
  valuationId: Types.ObjectId;
  sellerUserId: Types.ObjectId;
  agentId: Types.ObjectId;
  agentUserId: Types.ObjectId;
  agencyId?: Types.ObjectId;
  assignedByUserId?: Types.ObjectId;
  propertyId?: Types.ObjectId;
  listingId?: Types.ObjectId;
  status: ReferralStatus;
  history: StatusEvent[];
  agreementVersion?: string;
  pricing?: PricingSnapshot;
  attributionEndsAt?: Date;
  expiresAt: Date;
  contactLog: { at: Date; method: string; byUserId: Types.ObjectId }[];
  consultationAt?: Date;
  preExistingClientClaim?: { claimedAt: Date; note: string; resolution?: 'upheld' | 'rejected' };
  sale?: { priceMinor: number; currency: string; date: Date; reportedAt: Date; verifiedAt?: Date; verifiedBy?: Types.ObjectId; transactionKey: string };
  commission?: { basis: Record<string, unknown>; commissionMinor: number; feeMinor: number; taxMinor: number; totalMinor: number; currency: string; confirmedAt: Date };
  invoice?: { reference: string; createdAt: Date; billingIdempotencyKey: string; simulated: boolean };
  payment?: { status: 'unpaid' | 'paid' | 'refunded'; paidAt?: Date; providerEventIds: string[]; refundedMinor: number };
  disputes: { openedAt: Date; byUserId: Types.ObjectId; reason: string; resolvedAt?: Date; resolution?: string }[];
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema(
  {
    sellerRequestId: { type: Schema.Types.ObjectId, required: true, index: true },
    valuationId: { type: Schema.Types.ObjectId, required: true },
    sellerUserId: { type: Schema.Types.ObjectId, required: true, index: true },
    agentId: { type: Schema.Types.ObjectId, ref: 'Agent', required: true, index: true },
    agentUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    agencyId: { type: Schema.Types.ObjectId, ref: 'Agency', index: true },
    assignedByUserId: Schema.Types.ObjectId,
    propertyId: Schema.Types.ObjectId,
    listingId: Schema.Types.ObjectId,
    status: { type: String, required: true, index: true },
    history: { type: [Schema.Types.Mixed], default: [] },
    agreementVersion: String,
    pricing: { type: Schema.Types.Mixed },
    attributionEndsAt: Date,
    expiresAt: { type: Date, required: true, index: true },
    contactLog: { type: [Schema.Types.Mixed], default: [] },
    consultationAt: Date,
    preExistingClientClaim: Schema.Types.Mixed,
    sale: Schema.Types.Mixed,
    commission: Schema.Types.Mixed,
    invoice: Schema.Types.Mixed,
    payment: Schema.Types.Mixed,
    disputes: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true, collection: 'agent_referrals' },
);
schema.index({ sellerRequestId: 1, agentId: 1 }, { unique: true, name: 'one_referral_per_agent_per_request' });
// One success fee per sale: a sale key may be invoiced on one referral only.
schema.index({ 'sale.transactionKey': 1 }, { unique: true, partialFilterExpression: { 'invoice.billingIdempotencyKey': { $exists: true } }, name: 'one_invoice_per_sale' });
schema.index({ 'invoice.billingIdempotencyKey': 1 }, { unique: true, sparse: true });

export default mongoose.models.AgentReferral as mongoose.Model<IAgentReferral>
  ?? mongoose.model<IAgentReferral>('AgentReferral', schema);
