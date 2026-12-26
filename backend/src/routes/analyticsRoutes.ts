import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { requirePermission } from '../shared/authorization';
import {
  getActivityLog,
  getDashboardAnalytics,
  getRecentSubscriptions,
} from '../controllers/analyticsController';
import { heatmap, track } from '../modules/analytics';
import { protect, optionalAuth } from '../middleware/auth';

const router = express.Router();

// Public route - track events (can be called from frontend)
// Optional auth - if user is logged in, we capture their userId
router.post('/track', limiterFor('tracking'), optionalAuth, track);

// Admin-only routes
router.get('/activity-log', protect, requirePermission('audit.read'), getActivityLog);
router.get('/dashboard', protect, requirePermission('audit.read'), getDashboardAnalytics);
router.get('/heatmap', protect, requirePermission('audit.read'), heatmap);
router.get('/subscriptions/recent', protect, requirePermission('audit.read'), getRecentSubscriptions);

export default router;
