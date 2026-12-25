import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { requireConfirmedChange } from '../modules/identity';
import { requirePermission } from '../shared/authorization';
import {
  createAgentRequest,
  getAllAgentRequests,
  getAgentRequests,
  updateAgentRequestStatus,
  getAgentRequestStats,
} from '../controllers/agentRequestController';
import { protect } from '../middleware/auth';

const router = express.Router();

// Public routes
router.post('/', limiterFor('agentRequest'), createAgentRequest);

// Protected routes (for agents to view their assigned requests)
router.get('/agent/:agentId', protect, getAgentRequests);

// Admin routes
router.get('/stats', protect, requirePermission('inquiries.read'), getAgentRequestStats);
router.get('/', protect, requirePermission('inquiries.read'), getAllAgentRequests);
router.patch('/:id/status', protect, requirePermission('inquiries.manage'), requireConfirmedChange, updateAgentRequestStatus);

export default router;
