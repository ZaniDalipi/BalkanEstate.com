import express from 'express';
import { requirePermission } from '../shared/authorization';
import {
  createDiscountCode,
  generateDiscountCodes,
  validateDiscountCode,
  redeemDiscountCode,
  getAllDiscountCodes,
  deactivateDiscountCode,
  markDiscountCodeSent,
  deleteDiscountCode,
} from '../modules/promotions/presentation/discountCodeController';
import { optionalAuth, protect } from '../middleware/auth';
import { decryptPayload } from '../middleware/decryptPayload';
import { couponValidationRateLimiterIP } from '../middleware/rateLimiter';

const router = express.Router();

// Public routes (rate-limited to prevent code enumeration)
router.post('/validate', couponValidationRateLimiterIP, optionalAuth, decryptPayload, validateDiscountCode);

// Protected routes (authentication required)
router.post('/redeem', protect, redeemDiscountCode);

// Admin routes (authentication required)
router.post('/', protect, requirePermission('promotions.manage'), createDiscountCode);
router.post('/generate', protect, requirePermission('promotions.manage'), generateDiscountCodes);
router.get('/', protect, requirePermission('promotions.read'), getAllDiscountCodes);
router.patch('/:id/deactivate', protect, requirePermission('promotions.manage'), deactivateDiscountCode);
router.patch('/:id/mark-sent', protect, requirePermission('promotions.manage'), markDiscountCodeSent);
router.delete('/:id', protect, requirePermission('promotions.manage'), deleteDiscountCode);

export default router;
