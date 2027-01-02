import express from 'express';
import { requirePermission } from '../../../middleware/requirePermission';
import {
  getAgents,
  getAgentTotals,
  getAgent,
  getAgentByUserId,
  getAgentMarketInsights,
  getTopAgents,
} from './agentController';
import { updateAgentProfile, leaveAgency } from './agentProfileController';
import { addTestimonial, addReview, recomputeAgentScores } from './agentReviewController';
import { protect } from '../../../middleware/auth';
import { decryptPayload } from '../../../middleware/decryptPayload';

const router = express.Router();

// Public routes
router.get('/', getAgents);
router.get('/leaderboard', getTopAgents);
router.get('/totals', getAgentTotals);
router.get('/user/:userId', getAgentByUserId);
router.get('/:id', getAgent);
router.get('/:id/market-insights', getAgentMarketInsights);

// Protected routes
router.put('/profile', protect, decryptPayload, updateAgentProfile);
router.post('/:id/reviews', protect, addReview);
router.post('/:id/testimonials', protect, addTestimonial); // Deprecated - use /reviews instead
router.post('/leave-agency', protect, leaveAgency);
router.post('/admin/recompute-scores', protect, requirePermission('agencies.manage'), recomputeAgentScores);

export default router;
