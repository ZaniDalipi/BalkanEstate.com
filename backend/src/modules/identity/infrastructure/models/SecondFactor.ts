import mongoose, { Schema, type Types } from 'mongoose';

/** The authenticator app of one account. A collection of its own, so no answer about a person can carry it. */
export interface ISecondFactor {
  userId: Types.ObjectId;
  /** Encrypted with FIELD_ENCRYPTION_KEY. */
  secret: string;
  /** Missing until the first code was right; until then it protects nothing. */
  confirmedAt?: Date;
  /** The 30-second step of the last accepted code: a code counts once. */
  lastStep: number;
  /** Hashes; a used one is removed. */
  recoveryCodes: string[];
  /** Set while a code is being checked, so that codes are tried one after the other. */
  busyUntil?: Date;
}

const SecondFactorSchema = new Schema<ISecondFactor>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  secret: { type: String, required: true },
  confirmedAt: { type: Date },
  lastStep: { type: Number, required: true, default: 0 },
  recoveryCodes: { type: [String], default: [] },
  busyUntil: { type: Date },
});

export default mongoose.model<ISecondFactor>('SecondFactor', SecondFactorSchema);
