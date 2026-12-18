import mongoose, { Schema, type Document, type Types } from 'mongoose';

/**
 * A completed sale contributed by a professional. It becomes valuation
 * evidence only once an administrator verifies it against a document, and
 * never by the contributor's own hand. Opinions are not transactions: this
 * collection holds final prices only.
 */
export interface IMarketTransaction extends Document {
  _id: Types.ObjectId;
  contributorUserId: Types.ObjectId;
  contributorAgencyId?: Types.ObjectId;
  referralId?: Types.ObjectId;
  propertyKey: string;
  countryCode: string;
  cityId?: string;
  neighbourhood?: string;
  /** Rounded to ~100 m unless exact use is permitted. */
  lat: number;
  lng: number;
  locationPrecision: string;
  propertyType: string;
  areaSqm: number;
  areaBasis: string;
  landAreaSqm?: number;
  bedrooms?: number;
  floor?: number;
  totalFloors?: number;
  yearBuilt?: number;
  condition?: string;
  hasElevator?: boolean;
  hasParking?: boolean;
  views?: string[];
  salePriceMinor: number;
  currency: string;
  eurRate: number;
  eurRateDate: Date;
  transactionDate: Date;
  askingPriceMinor?: number;
  daysOnMarket?: number;
  verificationMethod: 'notarial_deed' | 'cadastre_record' | 'sale_contract' | 'bank_statement' | 'other_document';
  evidenceDocumentRef?: string;
  anonymizedUsePermitted: boolean;
  status: 'pending' | 'verified' | 'rejected';
  category: 'VERIFIED_TRANSACTION' | 'AUTHORIZED_TRANSACTION' | 'AGENCY_CONFIRMED_TRANSACTION';
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  reviewNote?: string;
  createdAt: Date;
}

const schema = new Schema<IMarketTransaction>(
  {
    contributorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contributorAgencyId: { type: Schema.Types.ObjectId, ref: 'Agency' },
    referralId: { type: Schema.Types.ObjectId },
    propertyKey: { type: String, required: true, index: true },
    countryCode: { type: String, required: true },
    cityId: String,
    neighbourhood: { type: String, maxlength: 120 },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    locationPrecision: { type: String, default: 'street' },
    propertyType: { type: String, required: true },
    areaSqm: { type: Number, required: true, min: 1 },
    areaBasis: { type: String, required: true },
    landAreaSqm: Number,
    bedrooms: Number,
    floor: Number,
    totalFloors: Number,
    yearBuilt: Number,
    condition: String,
    hasElevator: Boolean,
    hasParking: Boolean,
    views: { type: [String], default: undefined },
    salePriceMinor: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true },
    eurRate: { type: Number, required: true },
    eurRateDate: { type: Date, required: true },
    transactionDate: { type: Date, required: true },
    askingPriceMinor: Number,
    daysOnMarket: Number,
    verificationMethod: { type: String, required: true },
    evidenceDocumentRef: { type: String, maxlength: 300, select: false },
    anonymizedUsePermitted: { type: Boolean, required: true },
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending', index: true },
    category: { type: String, default: 'AGENCY_CONFIRMED_TRANSACTION' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    reviewNote: { type: String, maxlength: 1000 },
  },
  { timestamps: true, collection: 'market_transactions' },
);
schema.index({ countryCode: 1, status: 1, lat: 1, lng: 1 });
// One verified record per property and sale date, whoever submits it.
schema.index({ propertyKey: 1, transactionDate: 1 }, { unique: true, partialFilterExpression: { status: 'verified' }, name: 'one_verified_sale_per_property_date' });

export default mongoose.models.MarketTransaction as mongoose.Model<IMarketTransaction>
  ?? mongoose.model<IMarketTransaction>('MarketTransaction', schema);
