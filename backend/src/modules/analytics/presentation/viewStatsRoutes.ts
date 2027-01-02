import { limiterFor } from '../../../infrastructure/rateLimiting';
import express from 'express';
import { getEntityStats, getComparisonStats } from './entityStatsController';
import { getMyPropertiesStats, getMyAgentStats, getMyAgencyStats } from './myStatsController';
import { getDashboardOverview } from './statsDashboardController';
import { generateReport } from './statsReportController';
import { trackView, updateViewDuration } from './trackViewController';
import { protect, optionalAuth } from '../../../middleware/auth';

const router = express.Router();

/**
 * @swagger
 * /api/view-stats/track:
 *   post:
 *     summary: Track a page view
 *     tags: [View Statistics]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - entityType
 *               - entityId
 *             properties:
 *               entityType:
 *                 type: string
 *                 enum: [property, agent, agency]
 *               entityId:
 *                 type: string
 *               sessionId:
 *                 type: string
 *               referrer:
 *                 type: string
 *               duration:
 *                 type: number
 *     responses:
 *       201:
 *         description: View tracked successfully
 */
router.post('/track', limiterFor('tracking'), optionalAuth, trackView);

/**
 * @swagger
 * /api/view-stats/{viewId}/duration:
 *   patch:
 *     summary: Update view duration
 *     tags: [View Statistics]
 *     parameters:
 *       - in: path
 *         name: viewId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               duration:
 *                 type: number
 *     responses:
 *       200:
 *         description: Duration updated
 */
router.patch('/:viewId/duration', limiterFor('tracking'), updateViewDuration);
// Also accept POST for navigator.sendBeacon() which only sends POST requests
router.post('/:viewId/duration', limiterFor('tracking'), updateViewDuration);

/**
 * @swagger
 * /api/view-stats/my-properties:
 *   get:
 *     summary: Get view statistics for user's properties
 *     tags: [View Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, all]
 *           default: 30d
 *     responses:
 *       200:
 *         description: Properties statistics
 */
router.get('/my-properties', protect, getMyPropertiesStats);

/**
 * @swagger
 * /api/view-stats/my-agent-profile:
 *   get:
 *     summary: Get view statistics for agent's profile
 *     tags: [View Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, all]
 *           default: 30d
 *     responses:
 *       200:
 *         description: Agent profile statistics
 */
router.get('/my-agent-profile', protect, getMyAgentStats);

/**
 * @swagger
 * /api/view-stats/my-agency:
 *   get:
 *     summary: Get view statistics for user's agency
 *     tags: [View Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, all]
 *           default: 30d
 *     responses:
 *       200:
 *         description: Agency statistics
 */
router.get('/my-agency', protect, getMyAgencyStats);

/**
 * @swagger
 * /api/view-stats/comparison:
 *   get:
 *     summary: Get comparison statistics (week over week, month over month)
 *     tags: [View Statistics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Comparison statistics
 */
router.get('/comparison', protect, getComparisonStats);

/**
 * @swagger
 * /api/view-stats/dashboard:
 *   get:
 *     summary: Get dashboard overview with all stats
 *     tags: [View Statistics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard overview
 */
router.get('/dashboard', protect, getDashboardOverview);

/**
 * @swagger
 * /api/view-stats/report:
 *   get:
 *     summary: Generate analytics report (Premium only)
 *     tags: [View Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d]
 *           default: 30d
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [json, csv]
 *           default: json
 *     responses:
 *       200:
 *         description: Analytics report
 *       403:
 *         description: Premium subscription required
 */
router.get('/report', protect, generateReport);

/**
 * @swagger
 * /api/view-stats/{entityType}/{entityId}:
 *   get:
 *     summary: Get view statistics for a specific entity
 *     tags: [View Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: entityType
 *         required: true
 *         schema:
 *           type: string
 *           enum: [property, agent, agency]
 *       - in: path
 *         name: entityId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, all]
 *           default: 30d
 *     responses:
 *       200:
 *         description: Entity statistics
 */
router.get('/:entityType/:entityId', protect, getEntityStats);

export default router;
