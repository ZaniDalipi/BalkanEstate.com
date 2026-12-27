import mongoose, { Schema, type Document } from 'mongoose';

export type BookingSide = 'own' | 'agency';

/** Which place one listing took, and who posted it. A listing takes one place, once. */
export interface IListingBooking extends Document {
  listingId: mongoose.Types.ObjectId;
  postedBy: mongoose.Types.ObjectId;
  side: BookingSide;
  agencyId?: mongoose.Types.ObjectId;
  /** Empty when only the number of listings online counts, as on the free plan. */
  amountId?: mongoose.Types.ObjectId;
  bookedAt: Date;
}

const listingBookingSchema = new Schema<IListingBooking>({
  listingId: { type: Schema.Types.ObjectId, required: true, unique: true },
  postedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  side: { type: String, enum: ['own', 'agency'], required: true },
  agencyId: { type: Schema.Types.ObjectId, ref: 'Agency' },
  amountId: { type: Schema.Types.ObjectId, ref: 'ListingAmount' },
  bookedAt: { type: Date, required: true },
});

listingBookingSchema.index({ amountId: 1, postedBy: 1, side: 1 });
listingBookingSchema.index({ postedBy: 1, side: 1, bookedAt: 1 });

export default mongoose.model<IListingBooking>('ListingBooking', listingBookingSchema);
