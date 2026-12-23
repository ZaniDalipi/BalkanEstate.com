import mongoose, { Document, Schema } from 'mongoose';
import type { SavedFilters } from '../modules/savedSearches/domain/savedFilters';

export interface ISavedSearch extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  /** As stored: read it through `modules/savedSearches`, which checks it. */
  filters: SavedFilters;
  /** The rules it was saved under; absent on searches from before version 2. */
  criteriaVersion?: number;
  drawnBoundsJSON: string | null;
  lastAccessed: Date;
  seenPropertyIds: string[];
  // Alert settings
  alertsEnabled: boolean;
  alertFrequency: 'instant' | 'daily' | 'weekly';
  lastAlertSentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SavedSearchSchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
    },
    filters: {
      type: Schema.Types.Mixed,
      default: {},
    },
    criteriaVersion: {
      type: Number,
    },
    drawnBoundsJSON: {
      type: String,
      default: null,
    },
    lastAccessed: {
      type: Date,
      default: Date.now,
    },
    seenPropertyIds: {
      type: [String],
      default: [],
    },
    // Alert settings
    alertsEnabled: {
      type: Boolean,
      default: true, // Enable by default for new saved searches
    },
    alertFrequency: {
      type: String,
      enum: ['instant', 'daily', 'weekly'],
      default: 'instant',
    },
    lastAlertSentAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<ISavedSearch>('SavedSearch', SavedSearchSchema);
