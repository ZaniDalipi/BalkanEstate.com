import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import {
  createValuationController,
  getValuationController,
  getValuationHistoryController,
  getCityStatsController,
} from '../controllers/propertyValuationController';
import { protect, optionalAuth } from '../middleware/auth';

const router = express.Router();

// Every route is rate limited: per user when signed in, per IP for anonymous
// visitors. optionalAuth identifies the user first without requiring a login.
router.use(optionalAuth, limiterFor('ai'));

// Public routes
router.post('/', createValuationController);
router.get('/stats/:city/:country', getCityStatsController);
router.get('/:id', getValuationController);

// Protected routes (requires authentication)
router.get('/user/history', protect, getValuationHistoryController);

export default router;
