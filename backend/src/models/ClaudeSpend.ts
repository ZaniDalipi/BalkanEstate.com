import mongoose, { Document, Schema } from 'mongoose';

/** The `account` of the row that counts the whole site. */
export const WHOLE_SITE = 'site';

/** What was spent on Claude in one calendar month (UTC): one row for the site and one per account. Read by modules/ai to stop at the limits. */
export interface IClaudeSpend extends Document {
  /** "2026-12" */
  month: string;
  /** A user id, or WHOLE_SITE. */
  account: string;
  costUsd: number;
  calls: number;
}

const ClaudeSpendSchema = new Schema<IClaudeSpend>(
  {
    month: { type: String, required: true },
    account: { type: String, required: true },
    costUsd: { type: Number, required: true, default: 0 },
    calls: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

ClaudeSpendSchema.index({ month: 1, account: 1 }, { unique: true });
// Kept for a little over a year, then deleted by MongoDB.
ClaudeSpendSchema.index({ createdAt: 1 }, { expireAfterSeconds: 400 * 24 * 60 * 60 });

export default mongoose.model<IClaudeSpend>('ClaudeSpend', ClaudeSpendSchema);
