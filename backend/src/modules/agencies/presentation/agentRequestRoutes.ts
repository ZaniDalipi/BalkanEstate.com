import { limiterFor } from '../../../infrastructure/rateLimiting';
import express from 'express';
import { requirePermission } from '../../../middleware/requirePermission';
import {
  createAgentRequest,
  getAllAgentRequests,
  getAgentRequests,
  updateAgentRequestStatus,
  getAgentRequestStats,
} from './agentRequestController';
import { protect } from '../../../middleware/auth';

const router = express.Router();

// Public routes
router.post('/', limiterFor('agentRequest'), createAgentRequest);

// An agent's own assigned requests (checked in the handler)
router.get('/agent/:agentId', protect, getAgentRequests);

// Admin routes: requests hold visitors' email and phone
router.get('/stats', protect, requirePermission('inquiries.read'), getAgentRequestStats);
router.get('/', protect, requirePermission('inquiries.read'), getAllAgentRequests);
router.patch('/:id/status', protect, requirePermission('inquiries.manage'), updateAgentRequestStatus);

export default router;
