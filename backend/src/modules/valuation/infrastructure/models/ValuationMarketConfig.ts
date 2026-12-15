import mongoose, { Schema, type Document } from 'mongoose';

/** Per-market switches and thresholds, edited by administrators. */
export interface IValuationMarketConfig extends Document {
  countryCode: string;
  valuationV2Enabled: boolean;
  agentMatchingEnabled: boolean;
  sellerReferralsEnabled: boolean;
  referralBillingApproved: boolean;
  legalApprovalRef?: string;
  operatingEntity?: string;
  requiredAgreementVersion?: string;
  attributionDays: number;
  referralExpiryHours: number;
  thresholds?: { minForRange?: number; minForEstimate?: number; strongEvidence?: number; minQualityForEstimate?: number; maxDispersion?: number };
  updatedBy?: mongoose.Types.ObjectId;
}

const schema = new Schema<IValuationMarketConfig>(
  {
    countryCode: { type: String, required: true, unique: true },
    valuationV2Enabled: { type: Boolean, default: true },
    agentMatchingEnabled: { type: Boolean, default: true },
    sellerReferralsEnabled: { type: Boolean, default: false },
    referralBillingApproved: { type: Boolean, default: false },
    legalApprovalRef: String,
    operatingEntity: String,
    requiredAgreementVersion: String,
    attributionDays: { type: Number, default: 180, min: 1, max: 730 },
    referralExpiryHours: { type: Number, default: 72, min: 1, max: 720 },
    thresholds: { type: Schema.Types.Mixed },
    updatedBy: Schema.Types.ObjectId,
  },
  { timestamps: true, collection: 'valuation_market_configs' },
);

export default mongoose.models.ValuationMarketConfig as mongoose.Model<IValuationMarketConfig>
  ?? mongoose.model<IValuationMarketConfig>('ValuationMarketConfig', schema);
