import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { getViewingAvailability, scheduleViewing, getMyViewings, getSellerViewings, updateViewingStatus } from '../controllers/viewingController';
import { optionalAuth, protect } from '../middleware/auth';

const router = express.Router();

// Get available viewing slots for a property (public)
router.get('/availability/:propertyId', getViewingAvailability);

// Schedule a viewing (public, rate limited; a signed-in visitor finds it in their account)
router.post('/', limiterFor('viewing'), optionalAuth, scheduleViewing);

// The viewings the signed-in person asked for (private)
router.get('/mine', protect, getMyViewings);

// Get all viewings for the authenticated seller (private)
router.get('/seller', protect, getSellerViewings);

// Update viewing status - approve/reject/complete (private)
router.patch('/:viewingId/status', protect, updateViewingStatus);

export default router;
