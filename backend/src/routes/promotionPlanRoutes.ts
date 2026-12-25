import express from 'express';
import {
  getPromotionPlans,
  getAdminPromotionPlans,
  createPromotionPlan,
  updatePromotionPlan,
  deletePromotionPlan,
  togglePromotionPlanStatus,
  seedPromotionPlans,
} from '../controllers/promotionPlanController';
import { protect } from '../middleware/auth';
import { requireConfirmedChange } from '../modules/identity';
import { requirePermission } from '../shared/authorization';

const router = express.Router();

// Public routes
router.get('/', getPromotionPlans);

// Admin routes
router.get('/admin', protect, requirePermission('promotions.read'), getAdminPromotionPlans);
router.post('/', protect, requirePermission('promotions.manage'), requireConfirmedChange, createPromotionPlan);
router.put('/:id', protect, requirePermission('promotions.manage'), requireConfirmedChange, updatePromotionPlan);
router.delete('/:id', protect, requirePermission('promotions.manage'), requireConfirmedChange, deletePromotionPlan);
router.post('/:id/toggle-status', protect, requirePermission('promotions.manage'), requireConfirmedChange, togglePromotionPlanStatus);
router.post('/seed', protect, requirePermission('promotions.manage'), requireConfirmedChange, seedPromotionPlans);

export default router;
