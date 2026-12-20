import mongoose, { Schema, type Document, type Types } from 'mongoose';

/** Opt-in notifications: a value update, or a suitable professional becoming available. */
export interface IValuationAlert extends Document {
  valuationId: Types.ObjectId;
  userId: Types.ObjectId;
  kind: 'value_update' | 'agent_available';
  active: boolean;
}

const schema = new Schema<IValuationAlert>(
  {
    valuationId: { type: Schema.Types.ObjectId, required: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    kind: { type: String, enum: ['value_update', 'agent_available'], required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'valuation_alerts' },
);
schema.index({ valuationId: 1, userId: 1, kind: 1 }, { unique: true });

export default mongoose.models.ValuationAlert as mongoose.Model<IValuationAlert>
  ?? mongoose.model<IValuationAlert>('ValuationAlert', schema);
