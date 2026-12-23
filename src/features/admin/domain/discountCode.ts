/** A discount code as the admin manages it. */
export interface DiscountCode {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validFrom: string;
  validUntil: string;
  usageLimit: number;
  usedCount: number;
  usedBy: string[];
  isActive: boolean;
  isSent?: boolean;
  sentAt?: string;
  applicablePlans?: string[];
  minimumPurchaseAmount?: number;
  description?: string;
  source?: string;
  createdAt: string;
}
