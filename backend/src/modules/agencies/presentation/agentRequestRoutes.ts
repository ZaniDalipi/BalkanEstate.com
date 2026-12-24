import express from 'express';
import {
  createAgentRequest,
  getAllAgentRequests,
  getAgentRequests,
  updateAgentRequestStatus,
  getAgentRequestStats,
} from './agentRequestController';
import { checkAdminRole } from '../../../middleware/adminAuth';
import { protect } from '../../../middleware/auth';

const router = express.Router();

// Public routes
router.post('/', createAgentRequest);

// An agent's own assigned requests (checked in the handler)
router.get('/agent/:agentId', protect, getAgentRequests);

// Admin routes: requests hold visitors' email and phone
router.get('/stats', protect, checkAdminRole, getAgentRequestStats);
router.get('/', protect, checkAdminRole, getAllAgentRequests);
router.patch('/:id/status', protect, checkAdminRole, updateAgentRequestStatus);

export default router;
