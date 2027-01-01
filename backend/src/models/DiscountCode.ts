import mongoose, { Document, Schema } from 'mongoose';
import { fromMinor, toMinor } from '../modules/billing/domain/money';
import { discountMinor } from '../modules/billing/domain/quote';

export interface IDiscountCode extends Document {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number; // Percentage (0-100) or fixed amount in EUR
  minPurchaseAmount?: number; // Minimum purchase amount required
  maxDiscountAmount?: number; // Maximum discount cap (for percentage discounts)
  validFrom: Date;
  validUntil: Date;
  usageLimit: number; // Total number of times code can be used (usually 1 for single-use)
  usedCount: number; // Times the code has been used
  applicablePlans?: string[]; // Empty = all plans, otherwise specific plan IDs
  createdBy: mongoose.Types.ObjectId; // Admin who created the code
  usedBy: mongoose.Types.ObjectId[]; // Users who have used this code
  isActive: boolean;
  description?: string; // Internal note about this code
  /** The one plan this code starts. Unlike `applicablePlans` it never opens a dearer plan of the same family. */
  onlyPlan?: string;
  /** Set on a code somebody gets for an invoice they paid: the plan it starts counts as paid with this. */
  invoice?: { number: string; amountMinor: number; currency: string };
  /** Who the code was made for. */
  sentTo?: { name: string; email: string };
  source?: string; // Where this code came from (e.g., 'gamification', 'admin', 'promotion')
  isSent: boolean; // Whether an admin has marked this code as already sent to a recipient
  sentAt?: Date; // When the code was marked as sent
  createdAt: Date;
  updatedAt: Date;

  // Methods
  isValid(userId?: string, planId?: string, purchaseAmount?: number): { valid: boolean; reason?: string };
  calculateDiscount(originalPrice: number): number;
}

const paidInvoiceSchema = new Schema<NonNullable<IDiscountCode['invoice']>>(
  { number: { type: String, required: true }, amountMinor: { type: Number, required: true, min: 1 }, currency: { type: String, required: true } }, { _id: false },
);
const receiverSchema = new Schema<NonNullable<IDiscountCode['sentTo']>>({ name: String, email: { type: String, lowercase: true } }, { _id: false });

const discountCodeSchema = new Schema<IDiscountCode>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true,
      default: 'percentage',
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator(this: IDiscountCode, value: number) { return Number.isFinite(value) && (this.discountType !== 'percentage' || value <= 100); },
        message: 'A percentage discount cannot be more than 100',
      },
    },
    minPurchaseAmount: {
      type: Number,
      min: 0,
    },
    maxDiscountAmount: {
      type: Number,
      min: 0,
    },
    validFrom: {
      type: Date,
      required: true,
      default: Date.now,
    },
    validUntil: {
      type: Date,
      required: true,
    },
    usageLimit: {
      type: Number,
      required: true,
      default: 1, // Single-use by default
      min: 1,
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    applicablePlans: [{
      type: String,
    }],
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    usedBy: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],
    isActive: {
      type: Boolean,
      default: true,
    },
    description: {
      type: String,
    },
    source: {
      type: String,
      enum: ['gamification', 'admin', 'promotion', 'referral', 'seasonal', 'residence', 'invoice', 'gift'],
      default: 'admin',
    },
    onlyPlan: { type: String },
    invoice: { type: paidInvoiceSchema },
    sentTo: { type: receiverSchema },
    isSent: {
      type: Boolean,
      default: false,
    },
    sentAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
discountCodeSchema.index({ code: 1, isActive: 1 });
discountCodeSchema.index({ validFrom: 1, validUntil: 1 });
discountCodeSchema.index({ source: 1 });

// Get the plan family for flexible matching (e.g. buyer_monthly and buyer_pro_monthly both → 'buyer')
function getPlanFamily(planId: string): string {
  const id = planId.toLowerCase();
  if (id.startsWith('buyer')) return 'buyer';
  if (id.includes('enterprise') || id.startsWith('seller_enterprise')) return 'enterprise';
  if (id.startsWith('seller_pro') || id === 'pro_monthly' || id === 'pro_yearly') return 'seller_pro';
  if (id.startsWith('agent_pro') || id.startsWith('agent_')) return 'agent_pro';
  if (id.startsWith('listing_promotion')) return 'listing_promotion';
  return id;
}

// Method to check if code is valid
discountCodeSchema.methods.isValid = function(userId?: string, planId?: string, purchaseAmount?: number): { valid: boolean; reason?: string } {
  const now = new Date();

  // Check if active
  if (!this.isActive) {
    return { valid: false, reason: 'Code is no longer active' };
  }

  // Check date range
  if (now < this.validFrom) {
    return { valid: false, reason: 'Code is not yet valid' };
  }
  if (now > this.validUntil) {
    return { valid: false, reason: 'Code has expired' };
  }

  // Check usage limit
  if (this.usedCount >= this.usageLimit) {
    return { valid: false, reason: 'Code has reached maximum usage limit' };
  }

  // Check if user has already used this code
  if (userId && this.usedBy.some((id: mongoose.Types.ObjectId) => id.toString() === userId)) {
    return { valid: false, reason: 'You have already used this code' };
  }

  // Check minimum purchase amount
  if (this.minPurchaseAmount && purchaseAmount && purchaseAmount < this.minPurchaseAmount) {
    return { valid: false, reason: `Minimum purchase amount is €${this.minPurchaseAmount}` };
  }

  // Check applicable plans - use family matching for flexibility
  if (this.applicablePlans && this.applicablePlans.length > 0) {
    if (!planId) {
      return { valid: false, reason: 'This code is restricted to specific plans' };
    }
    const incomingFamily = getPlanFamily(planId);
    const matches = this.applicablePlans.some((ap: string) =>
      ap === planId || getPlanFamily(ap) === incomingFamily
    );
    if (!matches) {
      return { valid: false, reason: 'This code is not valid for the selected plan' };
    }
  }

  return { valid: true };
};

// Method to calculate discount amount
discountCodeSchema.methods.calculateDiscount = function(originalPrice: number): number {
  return fromMinor(discountMinor(toMinor(originalPrice), this as IDiscountCode));
};

export default mongoose.model<IDiscountCode>('DiscountCode', discountCodeSchema);
