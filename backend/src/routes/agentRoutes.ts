import express from 'express';
import { requireConfirmedChange } from '../modules/identity';
import { requirePermission } from '../shared/authorization';
import {
  getAgents,
  getAgentTotals,
  getAgent,
  getAgentByUserId,
  updateAgentProfile,
  addTestimonial,
  addReview,
  getAgentMarketInsights,
  getTopAgents,
  recomputeAgentScores,
} from '../controllers/agentController';
import { postLeave } from '../modules/agencies';
import { protect } from '../middleware/auth';
import { getAgentPlaces } from '../modules/directory';
import { decryptPayload } from '../middleware/decryptPayload';

const router = express.Router();

// Public routes
router.get('/', getAgents);
router.get('/leaderboard', getTopAgents);
router.get('/totals', getAgentTotals);
router.get('/places', getAgentPlaces);
router.get('/user/:userId', getAgentByUserId);
router.get('/:id', getAgent);
router.get('/:id/market-insights', getAgentMarketInsights);

// Protected routes
router.put('/profile', protect, decryptPayload, updateAgentProfile);
router.post('/:id/reviews', protect, addReview);
router.post('/:id/testimonials', protect, addTestimonial); // Deprecated - use /reviews instead
router.post('/leave-agency', protect, postLeave);
router.post('/admin/recompute-scores', protect, requirePermission('agencies.manage'), requireConfirmedChange, recomputeAgentScores);

export default router;
