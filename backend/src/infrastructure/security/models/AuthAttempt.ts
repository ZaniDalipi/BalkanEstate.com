import mongoose, { Schema } from 'mongoose';

/** One counter of tries. `key` is a hash, so the collection holds no email or address. */
export interface IAuthAttempt {
  key: string;
  count: number;
  waitUntil?: Date;
  expiresAt: Date;
}

const AuthAttemptSchema = new Schema<IAuthAttempt>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
  waitUntil: { type: Date },
  expiresAt: { type: Date, required: true },
});
AuthAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model<IAuthAttempt>('AuthAttempt', AuthAttemptSchema);
