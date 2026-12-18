import mongoose, { Schema, type Document } from 'mongoose';
import { PRICING_MODELS, type PricingRule } from '../../domain/referralPricing';

export type IReferralPricingRule = Omit<PricingRule, 'id'> & Document;

const schema = new Schema(
  {
    model: { type: String, enum: PRICING_MODELS, required: true },
    countryCode: String,
    agencyId: String,
    agentId: String,
    plan: String,
    propertyCategory: String,
    campaign: String,
    agreementVersion: { type: String, required: true },
    fixedFeeMinor: { type: Number, min: 0, validate: Number.isInteger },
    successRateBp: { type: Number, min: 0, max: 10_000, validate: Number.isInteger },
    successFeeCapMinor: { type: Number, min: 0, validate: Number.isInteger },
    taxRateBp: { type: Number, min: 0, max: 10_000, validate: Number.isInteger },
    currency: { type: String, default: 'EUR' },
    attributionDays: { type: Number, default: 180, min: 1, max: 730 },
    enabled: { type: Boolean, default: false },
    validFrom: { type: String, required: true },
    validTo: String,
  },
  { timestamps: true, collection: 'referral_pricing_rules' },
);

export default mongoose.models.ReferralPricingRule as mongoose.Model<IReferralPricingRule>
  ?? mongoose.model<IReferralPricingRule>('ReferralPricingRule', schema);
