import mongoose, { Document, Schema, Types } from 'mongoose';

/**
 * A listing the owner approved for import that hasn't been imported yet.
 * Removed as each one is processed, so whatever is left after an import was
 * cut off is exactly what "Continue import" still has to do.
 */
export interface IFeedImportQueueItem extends Document {
  source: Types.ObjectId;
  rawId: string;
  /** Position in the approved list, so a continued import keeps the order. */
  order: number;
  /** The fetched listing (RawListing), gzipped JSON. */
  payload: Buffer;
  queuedAt: Date;
}

const FeedImportQueueItemSchema = new Schema<IFeedImportQueueItem>({
  source: { type: Schema.Types.ObjectId, ref: 'ListingSource', required: true },
  rawId: { type: String, required: true },
  order: { type: Number, required: true },
  payload: { type: Buffer, required: true },
  queuedAt: { type: Date, default: Date.now },
});

FeedImportQueueItemSchema.index({ source: 1, rawId: 1 }, { unique: true });
FeedImportQueueItemSchema.index({ source: 1, order: 1 });
FeedImportQueueItemSchema.index({ queuedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export default mongoose.model<IFeedImportQueueItem>('FeedImportQueueItem', FeedImportQueueItemSchema);
