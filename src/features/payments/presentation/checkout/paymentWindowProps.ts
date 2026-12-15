import type { PlanInterval } from '../../domain/checkout';

export interface PaymentWindowProps {
  isOpen: boolean;
  onClose: () => void;
  planName: string;
  planPrice: number;
  /** 'once' for one-time payments such as promotions. */
  planInterval: PlanInterval;
  /** Passed by callers; the checkout does not use it. */
  userRole: 'buyer' | 'private_seller' | 'agent';
  /** Passed by callers; the checkout does not use it. */
  userEmail?: string;
  /** The country to pay from; detected from the profile and browser when missing. */
  userCountry?: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
  discountPercent?: number;
  productId?: string;
  /** Passed by callers; the checkout does not use it. */
  onEnterpriseSelected?: () => void;
  /** A code to fill in and check as the window opens (e.g. won in the discount game). */
  initialDiscountCode?: string;
}
