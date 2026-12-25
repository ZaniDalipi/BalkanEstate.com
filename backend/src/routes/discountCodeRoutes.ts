import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { requireConfirmedChange } from '../modules/identity';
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

const router = express.Router();

// Public routes (rate-limited to prevent code enumeration)
router.post('/validate', limiterFor('code'), optionalAuth, decryptPayload, validateDiscountCode);

// Protected routes (authentication required)
router.post('/redeem', protect, redeemDiscountCode);

// Admin routes (authentication required)
router.post('/', protect, requirePermission('promotions.manage'), requireConfirmedChange, createDiscountCode);
router.post('/generate', protect, requirePermission('promotions.manage'), requireConfirmedChange, generateDiscountCodes);
router.get('/', protect, requirePermission('promotions.read'), getAllDiscountCodes);
router.patch('/:id/deactivate', protect, requirePermission('promotions.manage'), requireConfirmedChange, deactivateDiscountCode);
router.patch('/:id/mark-sent', protect, requirePermission('promotions.manage'), requireConfirmedChange, markDiscountCodeSent);
router.delete('/:id', protect, requirePermission('promotions.manage'), requireConfirmedChange, deleteDiscountCode);

export default router;
