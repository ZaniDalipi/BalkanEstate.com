import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { requireConfirmedChange } from '../modules/identity';
import { requirePermission } from '../shared/authorization';
import {
  createCoupon,
  validateCoupon,
  getAllCoupons,
  getPublicCoupons,
  getCouponDetails,
  updateCoupon,
  deleteCoupon,
} from '../modules/promotions/presentation/couponController';
import { protect } from '../middleware/auth';

const router = express.Router();

// Public routes
router.get('/public', getPublicCoupons); // Get public coupons

// Protected routes (rate-limited to prevent code enumeration)
router.post('/validate', limiterFor('code'), protect, validateCoupon); // Validate a coupon code

// Admin routes
router.post('/', protect, requirePermission('promotions.manage'), requireConfirmedChange, createCoupon); // Create coupon (admin)
router.get('/', protect, requirePermission('promotions.read'), getAllCoupons); // Get all coupons (admin)
router.get('/:id', protect, requirePermission('promotions.read'), getCouponDetails); // Get coupon details (admin)
router.put('/:id', protect, requirePermission('promotions.manage'), requireConfirmedChange, updateCoupon); // Update coupon (admin)
router.delete('/:id', protect, requirePermission('promotions.manage'), requireConfirmedChange, deleteCoupon); // Disable coupon (admin)

export default router;
