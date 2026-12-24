import mongoose, { Document, Schema } from 'mongoose';

/** What the site has spent on Claude in one calendar month (UTC), read by modules/ai to stop at the budget. */
export interface IClaudeSpend extends Document {
  /** "2026-12" */
  month: string;
  costUsd: number;
  calls: number;
}

const ClaudeSpendSchema = new Schema<IClaudeSpend>(
  {
    month: { type: String, required: true, unique: true },
    costUsd: { type: Number, required: true, default: 0 },
    calls: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model<IClaudeSpend>('ClaudeSpend', ClaudeSpendSchema);
