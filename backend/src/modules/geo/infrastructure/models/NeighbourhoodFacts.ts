import mongoose, { Document, Schema } from 'mongoose';
import type { NeighbourhoodFacts } from '../../domain/neighbourhoods/facts/types';

/** Per-city cache of neighbourhood facts (OSM amenities, Wikipedia, Wikidata). */
export interface INeighbourhoodFacts extends Document {
  city: string;
  country: string;
  facts: NeighbourhoodFacts[];
  /** False when a source failed: the entry is retried sooner. */
  complete: boolean;
  schemaVersion: number;
  lastUpdated: Date;
}

const NeighbourhoodFactsSchema = new Schema<INeighbourhoodFacts>({
  city: { type: String, required: true },
  country: { type: String, required: true },
  facts: { type: Schema.Types.Mixed, required: true },
  complete: { type: Boolean, default: true },
  schemaVersion: { type: Number, default: 1 },
  lastUpdated: { type: Date, default: Date.now },
});

NeighbourhoodFactsSchema.index({ city: 1, country: 1 }, { unique: true });

export default mongoose.model<INeighbourhoodFacts>('NeighbourhoodFacts', NeighbourhoodFactsSchema);
