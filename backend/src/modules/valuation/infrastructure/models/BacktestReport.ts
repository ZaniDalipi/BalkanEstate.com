import mongoose, { Schema, type Document } from 'mongoose';

export interface IBacktestReport extends Document {
  modelVersion: string;
  ranAt: Date;
  groundTruth: 'verified_transactions';
  sampleSize: number;
  verified: boolean;
  note?: string;
  overall: Record<string, unknown>;
  benchmark: Record<string, unknown>;
  breakdowns: Record<string, unknown>;
}

const schema = new Schema<IBacktestReport>(
  {
    modelVersion: { type: String, required: true },
    ranAt: { type: Date, required: true, index: true },
    groundTruth: { type: String, default: 'verified_transactions' },
    sampleSize: { type: Number, required: true },
    verified: { type: Boolean, required: true },
    note: String,
    overall: { type: Schema.Types.Mixed, default: {} },
    benchmark: { type: Schema.Types.Mixed, default: {} },
    breakdowns: { type: Schema.Types.Mixed, default: {} },
  },
  { collection: 'valuation_backtest_reports', minimize: false },
);

export default mongoose.models.BacktestReport as mongoose.Model<IBacktestReport>
  ?? mongoose.model<IBacktestReport>('BacktestReport', schema);
