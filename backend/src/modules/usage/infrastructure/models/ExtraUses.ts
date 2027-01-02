import mongoose, { Schema, type Document } from 'mongoose';

/** Uses the team added to one account, on top of what its plan gives. */
export interface IExtraUses extends Document {
  userId: mongoose.Types.ObjectId;
  /** A limit of `utils/planLimits`, or LISTINGS_ONLINE. */
  feature: string;
  amount: number;
  /** The end of the month they are for; null when they stay. */
  until: Date | null;
}

const extraUsesSchema = new Schema<IExtraUses>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  feature: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  until: { type: Date, default: null },
}, { timestamps: true });

extraUsesSchema.index({ userId: 1, feature: 1, until: 1 }, { unique: true });

export default mongoose.model<IExtraUses>('ExtraUses', extraUsesSchema);
