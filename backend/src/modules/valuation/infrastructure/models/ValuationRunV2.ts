import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { ValuationOutcome } from '../../domain/valuationEngine';

/**
 * One V2 valuation: what was asked, what the engine answered, and enough to
 * reproduce it (model version, config hash, the evidence ids it used).
 *
 * Privacy: `address` and exact coordinates are returned only to the owner
 * (signed-in user, or the holder of the one-time access token). Selling
 * intent is stored here but never passed to the engine.
 */
export interface IValuationRunV2 extends Document {
  _id: Types.ObjectId;
  userId?: Types.ObjectId;
  accessTokenHash?: string;
  input: Record<string, unknown>;
  address?: string;
  countryCode: string;
  cityId?: string;
  cityName?: string;
  lat?: number;
  lng?: number;
  locationPrecision: string;
  subjectType: string;
  areaSqm: number;
  sellingIntent?: string;
  outcome: ValuationOutcome;
  status: string;
  estimateValue?: number;
  configHash: string;
  inputHash: string;
  evidenceIds: string[];
  recalculatedFrom?: Types.ObjectId;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IValuationRunV2>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    accessTokenHash: { type: String, select: false },
    input: { type: Schema.Types.Mixed, required: true },
    address: { type: String, maxlength: 300 },
    countryCode: { type: String, required: true, index: true },
    cityId: { type: String, index: true },
    cityName: { type: String, maxlength: 120 },
    lat: Number,
    lng: Number,
    locationPrecision: { type: String, required: true },
    subjectType: { type: String, required: true, index: true },
    areaSqm: { type: Number, required: true, min: 0 },
    sellingIntent: { type: String },
    outcome: { type: Schema.Types.Mixed, required: true },
    status: { type: String, required: true, index: true },
    estimateValue: Number,
    configHash: { type: String, required: true },
    inputHash: { type: String, required: true, index: true },
    evidenceIds: { type: [String], default: [] },
    recalculatedFrom: { type: Schema.Types.ObjectId },
    deletedAt: Date,
  },
  { timestamps: true, collection: 'valuation_v2_runs', minimize: false },
);
schema.index({ countryCode: 1, cityId: 1, createdAt: -1 });
schema.index({ createdAt: -1 });

export default mongoose.models.ValuationRunV2 as mongoose.Model<IValuationRunV2>
  ?? mongoose.model<IValuationRunV2>('ValuationRunV2', schema);
