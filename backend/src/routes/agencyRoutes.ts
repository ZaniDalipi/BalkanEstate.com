import express from 'express';
import { requireConfirmedChange } from '../modules/identity';
import { requirePermission } from '../shared/authorization';
import { acceptFile } from '../modules/uploads';
import {
  createAgency,
  getAgencies,
  getAgency,
  updateAgency,
  getFeaturedAgencies,
  uploadAgencyLogo,
  uploadAgencyCover,
  verifyInvitationCode,
  findAgencyByInvitationCode,
  addAgencyAdmin,
  removeAgencyAdmin,
  getAgencyCoupons,
  usePromotionCoupon,
  getAgencyAgents,
  sendPromotionCouponsEmailEndpoint,
  getTopAgencies,
  recomputeAgencyScores,
} from '../controllers/agencyController';
import { agencyTeamRouter, deleteAgent, postAddAgent, postJoinByInvitation, postLeave, postMakeCodes, postRedeemCode } from '../modules/agencies';
import { protect, optionalAuth } from '../middleware/auth';
import { forgetsOnChange } from '../middleware/cache';
import { getAgencyPlaces } from '../modules/directory';

const router = express.Router();
router.use(forgetsOnChange('/api/agencies', '/api/agents'));


// Public routes
router.get('/', getAgencies);
router.get('/places', getAgencyPlaces);
router.get('/featured/rotation', getFeaturedAgencies);

// Protected routes
router.post('/', protect, createAgency);
router.put('/:id', protect, updateAgency);
router.post('/:id/agents', protect, postAddAgent);
router.delete('/:id/agents/:agentId', protect, deleteAgent);
router.post('/join-by-code', protect, postJoinByInvitation);
router.post('/find-by-code', protect, findAgencyByInvitationCode);
router.post('/leave', protect, postLeave);

// Admin management routes
router.post('/:id/verify-code', protect, verifyInvitationCode);
router.post('/:id/admins', protect, addAgencyAdmin);
router.delete('/:id/admins/:userId', protect, removeAgencyAdmin);

// Image upload routes
router.post('/:id/upload-logo', protect, acceptFile('photo', 'logo'), uploadAgencyLogo);
router.post('/:id/upload-cover', protect, acceptFile('photo', 'cover'), uploadAgencyCover);

// Coupon management routes (new monetization system)
router.post('/:id/coupons/generate', protect, postMakeCodes); // Generate agent coupons (owner only)
router.post('/coupons/redeem', protect, postRedeemCode); // Redeem agent coupon (any user)
router.get('/:id/coupons', protect, getAgencyCoupons); // Get coupon status (owner + agents)
router.post('/:id/coupons/use-promotion', protect, usePromotionCoupon); // Use promotion coupon (owner + agents)
router.post('/:id/coupons/send-promotion-email', protect, sendPromotionCouponsEmailEndpoint); // Send promotion coupons email (owner only)
router.get('/:id/agents', protect, getAgencyAgents); // Get agent list with details (owner only)

router.use(agencyTeamRouter); // Seats, plans and shared listings of the team

// Leaderboard and admin routes (must be before catch-all /:country/:name)
router.get('/leaderboard', getTopAgencies);
router.post('/admin/recompute-scores', protect, requirePermission('agencies.manage'), requireConfirmedChange, recomputeAgencyScores);

// Catch-all public lookup routes (must be LAST — /:country/:name matches any two-segment path)
router.get('/:country/:name', optionalAuth, getAgency); // Format: /agencies/:country/:name (e.g., /agencies/albania/zano-real-estate)
router.get('/:idOrSlug', optionalAuth, getAgency); // Fallback for ID or single-segment slug lookups

export default router;
