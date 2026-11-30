import mongoose, { Document, Schema, Types } from 'mongoose';

/**
 * A listing page read during a feed fetch, kept so a fetch that was cut off
 * (server restart, error, the site timing out) continues where it stopped
 * instead of reading every page again. Gzipped; gone after a week.
 */
export interface IFeedPageCache extends Document {
  source: Types.ObjectId;
  url: string;
  html: Buffer;
  fetchedAt: Date;
}

const FeedPageCacheSchema = new Schema<IFeedPageCache>({
  source: { type: Schema.Types.ObjectId, ref: 'ListingSource', required: true },
  url: { type: String, required: true },
  html: { type: Buffer, required: true },
  fetchedAt: { type: Date, default: Date.now },
});

FeedPageCacheSchema.index({ source: 1, url: 1 }, { unique: true });
FeedPageCacheSchema.index({ fetchedAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

export default mongoose.model<IFeedPageCache>('FeedPageCache', FeedPageCacheSchema);
