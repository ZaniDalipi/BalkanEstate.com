import mongoose, { Schema, type Document } from 'mongoose';
import type { AmountKind } from '../../domain/listingPlan';

/** A number of listings somebody may post in one paid month or year, and how many of it are used. */
export interface IListingAmount extends Document {
  holderId: mongoose.Types.ObjectId;
  holderKind: 'user' | 'agency';
  kind: AmountKind;
  /** The plan that gives it: another plan starts an amount of its own. */
  planId: string;
  from: Date;
  until: Date;
  limit: number;
  /** Added by staff for this period only. */
  extra: number;
  used: number;
}

const listingAmountSchema = new Schema<IListingAmount>({
  holderId: { type: Schema.Types.ObjectId, required: true },
  holderKind: { type: String, enum: ['user', 'agency'], required: true },
  kind: { type: String, enum: ['month', 'year', 'month_share', 'agency_year'], required: true },
  planId: { type: String, required: true },
  from: { type: Date, required: true },
  until: { type: Date, required: true },
  limit: { type: Number, required: true, min: 0 },
  extra: { type: Number, default: 0, min: 0 },
  used: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

listingAmountSchema.index({ holderId: 1, kind: 1, planId: 1, until: 1 }, { unique: true });

export default mongoose.model<IListingAmount>('ListingAmount', listingAmountSchema);
