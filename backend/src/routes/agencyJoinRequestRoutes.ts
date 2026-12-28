import express from 'express';
import {
  getAgencyJoinRequests,
  getAgentJoinRequests,
  rejectJoinRequest,
  cancelJoinRequest,
} from '../controllers/agencyJoinRequestController';
import { postApproveJoin, postAskByInvitation, postAskToJoin } from '../modules/agencies';
import { protect } from '../middleware/auth';
import { forgetsOnChange } from '../middleware/cache';

const router = express.Router();
router.use(forgetsOnChange('/api/agencies', '/api/agents'));

// Create a join request
router.post('/', protect, postAskToJoin);

// Join agency using invitation code
router.post('/join-by-code', protect, postAskByInvitation);

// Get all join requests for the current agent
router.get('/my-requests', protect, getAgentJoinRequests);

// Get all join requests for an agency (agency owner only)
router.get('/agency/:agencyId', protect, getAgencyJoinRequests);

// Approve a join request (agency owner only)
router.put('/:requestId/approve', protect, postApproveJoin);

// Reject a join request (agency owner only)
router.put('/:requestId/reject', protect, rejectJoinRequest);

// Cancel a join request (agent only)
router.delete('/:requestId', protect, cancelJoinRequest);

export default router;
