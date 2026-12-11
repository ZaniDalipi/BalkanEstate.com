import mongoose, { Document, Schema, Types } from 'mongoose';

export type ListingAdapterType =
  | 'rss'
  | 'jsonFeed'
  | 'xmlFeed'
  | 'jsonLd'
  | 'htmlScrape'
  | 'customApi';

/** How the latest fetch for review went, kept so an unfinished one can be continued. */
export interface ListingSourceLastFetch {
  status: 'running' | 'done' | 'failed';
  /** The batch asked for: at most this many listings / only ones not imported yet. */
  limit?: number;
  newOnly?: boolean;
  /** Listings found on the catalogue pages, and listing pages read, so far. */
  found: number;
  read: number;
  startedAt: Date;
  updatedAt: Date;
  error?: string;
}

export interface IListingSource extends Document {
  /** Owning user. When set, imported listings are attributed to this user's sellerId. */
  userId?: Types.ObjectId;
  name: string;
  slug: string;
  baseUrl: string;
  enabled: boolean;
  adapterType: ListingAdapterType;
  adapterConfig: Record<string, unknown>;
  fieldMap: Record<string, string>;
  schedule?: string;
  acceptedTermsAt?: Date;
  rateLimitRpm?: number;
  lastRunAt?: Date;
  lastSuccessAt?: Date;
  lastErrorMessage?: string;
  /** Code of the last failure when it is a known one (e.g. a feed-settings problem), for the UI to translate. */
  lastErrorCode?: string;
  listingsImported: number;
  listingsUpdated: number;
  listingsFailed: number;
  lastFetch?: ListingSourceLastFetch;
  /**
   * Ids and page URLs of the listings earlier fetches brought for review,
   * imported or not, so the next batch continues after them. Not loaded
   * unless asked for (`+fetchedListingKeys`).
   */
  fetchedListingKeys?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const ListingSourceSchema = new Schema<IListingSource>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: /^[a-z0-9-]+$/,
    },
    baseUrl: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: false, index: true },
    adapterType: {
      type: String,
      enum: ['rss', 'jsonFeed', 'xmlFeed', 'jsonLd', 'htmlScrape', 'customApi'],
      required: true,
    },
    adapterConfig: { type: Schema.Types.Mixed, default: {} },
    fieldMap: { type: Schema.Types.Mixed, default: {} },
    schedule: { type: String },
    acceptedTermsAt: { type: Date },
    rateLimitRpm: { type: Number, min: 1 },
    lastRunAt: { type: Date },
    lastSuccessAt: { type: Date },
    lastErrorMessage: { type: String },
    lastErrorCode: { type: String },
    listingsImported: { type: Number, default: 0 },
    listingsUpdated: { type: Number, default: 0 },
    listingsFailed: { type: Number, default: 0 },
    lastFetch: {
      type: new Schema(
        {
          status: { type: String, enum: ['running', 'done', 'failed'], required: true },
          limit: { type: Number },
          newOnly: { type: Boolean },
          found: { type: Number, default: 0 },
          read: { type: Number, default: 0 },
          startedAt: { type: Date, required: true },
          updatedAt: { type: Date, required: true },
          error: { type: String },
        },
        { _id: false }
      ),
    },
    fetchedListingKeys: { type: [String], default: undefined, select: false },
  },
  { timestamps: true }
);

ListingSourceSchema.index({ enabled: 1, adapterType: 1 });
ListingSourceSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<IListingSource>('ListingSource', ListingSourceSchema);
