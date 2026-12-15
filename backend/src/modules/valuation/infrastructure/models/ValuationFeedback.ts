import mongoose, { Schema, type Document, type Types } from 'mongoose';

/** "Was this estimate helpful?" — feedback, never ground truth. */
export interface IValuationFeedback extends Document {
  valuationId: Types.ObjectId;
  userId?: Types.ObjectId;
  verdict: 'too_low' | 'about_right' | 'too_high' | 'unsure';
  createdAt: Date;
}

const schema = new Schema<IValuationFeedback>(
  {
    valuationId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId },
    verdict: { type: String, enum: ['too_low', 'about_right', 'too_high', 'unsure'], required: true },
  },
  { timestamps: true, collection: 'valuation_feedback' },
);
schema.index({ valuationId: 1 }, { unique: true, name: 'one_feedback_per_valuation' });

export default mongoose.models.ValuationFeedback as mongoose.Model<IValuationFeedback>
  ?? mongoose.model<IValuationFeedback>('ValuationFeedback', schema);
