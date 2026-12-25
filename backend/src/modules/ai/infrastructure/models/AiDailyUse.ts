import mongoose, { Schema } from 'mongoose';

/** Calls to Google AI on one UTC day: a row for the site and one per account, for each kind. */
export interface AiDailyUseRecord {
  day: string;
  kind: string;
  /** An account id, "ip:…" for a visitor, or "site". */
  account: string;
  calls: number;
  tokens: number;
  createdAt: Date;
}

const schema = new Schema<AiDailyUseRecord>({
  day: { type: String, required: true },
  kind: { type: String, required: true },
  account: { type: String, required: true },
  calls: { type: Number, default: 0 },
  tokens: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, expires: 60 * 24 * 60 * 60 },
});
schema.index({ day: 1, kind: 1, account: 1 }, { unique: true });

export default mongoose.model<AiDailyUseRecord>('AiDailyUse', schema);
