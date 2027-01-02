import express from 'express';
import {
  getPromotionPlans,
  getAdminPromotionPlans,
  createPromotionPlan,
  updatePromotionPlan,
  deletePromotionPlan,
  togglePromotionPlanStatus,
  seedPromotionPlans,
} from './promotionPlanController';
import { protect } from '../../../middleware/auth';
import { requirePermission } from '../../../middleware/requirePermission';

const router = express.Router();

// Public routes
router.get('/', getPromotionPlans);

// Admin routes
router.get('/admin', protect, requirePermission('promotions.read'), getAdminPromotionPlans);
router.post('/', protect, requirePermission('promotions.manage'), createPromotionPlan);
router.put('/:id', protect, requirePermission('promotions.manage'), updatePromotionPlan);
router.delete('/:id', protect, requirePermission('promotions.manage'), deletePromotionPlan);
router.post('/:id/toggle-status', protect, requirePermission('promotions.manage'), togglePromotionPlanStatus);
router.post('/seed', protect, requirePermission('promotions.manage'), seedPromotionPlans);

export default router;
