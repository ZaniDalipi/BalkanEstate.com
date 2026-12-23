import type { Property } from '@/src/shared/types';
import type { PromotionDuration, PromotionTierType } from '../../../domain/promotionTypes';

/** What the new-listing form gets back when the owner picks a promotion before the listing exists. */
export interface PendingPromotion {
  tier: string;
  duration: number;
  hasUrgent: boolean;
  couponCode?: string;
}

export interface PromotionSelectorProps {
  /** An existing listing… */
  propertyId?: string;
  /** …or one still being created. */
  pendingPropertyData?: Property;
  onSuccess?: () => void;
  onPaymentSuccess?: (promotion: PendingPromotion) => void;
  onSkip: () => void;
  onBack?: () => void;
  isSubmitting?: boolean;
  initialTier?: PromotionTierType;
  initialDuration?: PromotionDuration;
  initialCoupon?: string;
  /** Less padding inside a dialog. */
  inModal?: boolean;
  /** Extending the running promotion. */
  isExtension?: boolean;
  promotionId?: string;
  currentTier?: PromotionTierType;
  currentEndDate?: Date;
  /** Adding the urgent badge to a running promotion, with upgrade options. */
  focusUrgent?: boolean;
  hasUrgentBadge?: boolean;
}
