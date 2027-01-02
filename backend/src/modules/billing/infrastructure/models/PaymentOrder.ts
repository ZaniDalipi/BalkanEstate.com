import mongoose, { Schema, type Document } from 'mongoose';
import { ORDER_STATUSES, type OrderStatus } from '../../domain/orderState';

/** One checkout: what was ordered, at which price, and everything that happened to it. */
export interface IPaymentOrder extends Document {
  orderId: string;
  userId: mongoose.Types.ObjectId;
  productId: string;
  provider: 'paysera';
  status: OrderStatus;
  /** What has to be paid, in cents, fixed when the order was made. */
  amountMinor: number;
  listMinor: number;
  currency: string;
  discountCodeId?: mongoose.Types.ObjectId;
  discountCode?: string;
  /** Whether a use of the code is currently counted for this order. */
  codeHeld: boolean;
  providerRequestId?: string;
  subscriptionId?: mongoose.Types.ObjectId;
  history: { status: OrderStatus; at: Date; reason?: string; by?: mongoose.Types.ObjectId }[];
  createdAt: Date;
  updatedAt: Date;
}

const paymentOrderSchema = new Schema<IPaymentOrder>(
  {
    orderId: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    productId: { type: String, required: true },
    provider: { type: String, enum: ['paysera'], default: 'paysera' },
    status: { type: String, enum: ORDER_STATUSES, default: 'created' },
    amountMinor: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
    listMinor: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
    currency: { type: String, required: true },
    discountCodeId: { type: Schema.Types.ObjectId, ref: 'DiscountCode' },
    discountCode: String,
    codeHeld: { type: Boolean, default: false },
    providerRequestId: String,
    subscriptionId: { type: Schema.Types.ObjectId, ref: 'Subscription' },
    history: [{
      _id: false,
      status: { type: String, enum: ORDER_STATUSES, required: true },
      at: { type: Date, default: Date.now },
      reason: String,
      by: { type: Schema.Types.ObjectId, ref: 'User' },
    }],
  },
  { timestamps: true },
);
paymentOrderSchema.index({ status: 1, createdAt: 1 });

export default (mongoose.models.PaymentOrder as mongoose.Model<IPaymentOrder>)
  || mongoose.model<IPaymentOrder>('PaymentOrder', paymentOrderSchema);
