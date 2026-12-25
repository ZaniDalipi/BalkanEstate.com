import type React from 'react';
import type { CreateCouponData } from '../../hooks/usePromotionCouponManager';

/** What a coupon form section edits: the coupon being created. */
export interface CouponFieldProps {
  newCoupon: CreateCouponData;
  setNewCoupon: React.Dispatch<React.SetStateAction<CreateCouponData>>;
}
