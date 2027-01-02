import express from 'express';
import { protect } from '../../../middleware/auth';
import { agencyDashboardAuth } from './agencyDashboardAuth';
import { getAgents, getAgentPerformance } from './dashboardAgentsController';
import { getAnalytics, exportAnalytics } from './dashboardAnalyticsController';
import { getInquiries, assignInquiry } from './dashboardInquiriesController';
import { getOverview, getFinancial } from './dashboardOverviewController';
import { getProperties, bulkPropertyAction } from './dashboardPropertiesController';
import { getTeamFeed, getTeamNotes, createTeamNote } from './dashboardTeamController';
import { requireAgencyManager } from './requireAgencyManager';

const router = express.Router();

// All routes require authentication + agency dashboard authorization
// protect: validates JWT, attaches req.user
// agencyDashboardAuth: validates agencyId, checks owner/admin/member, checks subscription, attaches req.agency
// requireAgencyManager: owner and agency admins only. Members see their own listings and leads.

// Overview
router.get('/:agencyId/overview', protect, agencyDashboardAuth, getOverview);

// Agent management
router.get('/:agencyId/agents', protect, agencyDashboardAuth, getAgents);
router.get('/:agencyId/agents/:agentId/performance', protect, agencyDashboardAuth, getAgentPerformance);

// Property management
router.get('/:agencyId/properties', protect, agencyDashboardAuth, getProperties);
router.post('/:agencyId/properties/bulk-action', protect, agencyDashboardAuth, bulkPropertyAction);

// Inquiry management
router.get('/:agencyId/inquiries', protect, agencyDashboardAuth, getInquiries);
router.put('/:agencyId/inquiries/:inquiryId/assign', protect, agencyDashboardAuth, requireAgencyManager, assignInquiry);

// Analytics
router.get('/:agencyId/analytics', protect, agencyDashboardAuth, getAnalytics);
router.get('/:agencyId/analytics/export', protect, agencyDashboardAuth, requireAgencyManager, exportAnalytics);

// Financial
router.get('/:agencyId/financial', protect, agencyDashboardAuth, requireAgencyManager, getFinancial);

// Team feed & notes
router.get('/:agencyId/team-feed', protect, agencyDashboardAuth, getTeamFeed);
router.get('/:agencyId/team-notes', protect, agencyDashboardAuth, getTeamNotes);
router.post('/:agencyId/team-notes', protect, agencyDashboardAuth, createTeamNote);

export default router;
