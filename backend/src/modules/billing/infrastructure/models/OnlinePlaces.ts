import mongoose, { Schema, type Document } from 'mongoose';

/**
 * Listings somebody is putting online right now. Counting what is online and
 * adding one more are two steps; the ticket makes a second request wait its turn.
 */
export interface IOnlinePlaces extends Document {
  userId: mongoose.Types.ObjectId;
  ticket: number;
  pending: { listingId: mongoose.Types.ObjectId; at: Date }[];
}

const onlinePlacesSchema = new Schema<IOnlinePlaces>({
  userId: { type: Schema.Types.ObjectId, required: true, unique: true },
  ticket: { type: Number, default: 0 },
  pending: { type: [{ _id: false, listingId: Schema.Types.ObjectId, at: Date }], default: [] },
});

export default mongoose.model<IOnlinePlaces>('OnlinePlaces', onlinePlacesSchema);
