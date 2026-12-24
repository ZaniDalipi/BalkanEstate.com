import mongoose, { Document, Schema } from 'mongoose';
import type { PriceBasis, QuarterSample } from '../../domain/cityPriceQuarters';

/**
 * One city's recorded price for one calendar quarter.
 *
 * Built from the readings taken by every city market refresh during the
 * quarter (see `cityPriceQuarterService`). Unlike `CityMarketSnapshot`, these
 * rows are never pruned: they are the permanent price history of the city.
 */
export interface ICityPriceQuarter extends Document {
  city: string;
  country: string;
  countryCode: string;
  year: number;
  quarter: number;
  period: string;

  avgPricePerSqm: number;
  medianPricePerSqm: number;
  minPricePerSqm: number;
  maxPricePerSqm: number;
  closingPricePerSqm: number;
  avgRentalYield: number | null;
  sampleCount: number;
  firstSampledAt: Date;
  lastSampledAt: Date;

  samples: QuarterSample[];
}

const BASES: PriceBasis[] = ['live', 'research', 'unknown'];

const SampleSchema = new Schema<QuarterSample>(
  {
    pricePerSqm: { type: Number, required: true, min: 0 },
    rentalYield: { type: Number, min: 0 },
    basis: { type: String, enum: BASES, required: true },
    source: { type: String },
    sampledAt: { type: Date, required: true },
  },
  { _id: false },
);

const CityPriceQuarterSchema = new Schema<ICityPriceQuarter>(
  {
    city: { type: String, required: true },
    country: { type: String, required: true },
    countryCode: { type: String, required: true },
    year: { type: Number, required: true, min: 2000, max: 2200 },
    quarter: { type: Number, required: true, min: 1, max: 4 },
    period: { type: String, required: true },

    avgPricePerSqm: { type: Number, required: true, min: 0 },
    medianPricePerSqm: { type: Number, required: true, min: 0 },
    minPricePerSqm: { type: Number, required: true, min: 0 },
    maxPricePerSqm: { type: Number, required: true, min: 0 },
    closingPricePerSqm: { type: Number, required: true, min: 0 },
    avgRentalYield: { type: Number, default: null },
    sampleCount: { type: Number, required: true, min: 1 },
    firstSampledAt: { type: Date, required: true },
    lastSampledAt: { type: Date, required: true },

    samples: { type: [SampleSchema], default: [] },
  },
  { timestamps: true },
);

// One row per city per quarter; also serves "this city's history, in order".
CityPriceQuarterSchema.index({ city: 1, country: 1, year: 1, quarter: 1 }, { unique: true });

const CityPriceQuarter = mongoose.model<ICityPriceQuarter>('CityPriceQuarter', CityPriceQuarterSchema);

export default CityPriceQuarter;
