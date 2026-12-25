import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { getViewingAvailability, scheduleViewing, getSellerViewings, updateViewingStatus } from '../controllers/viewingController';
import { protect } from '../middleware/auth';

const router = express.Router();

// Get available viewing slots for a property (public)
router.get('/availability/:propertyId', getViewingAvailability);

// Schedule a viewing (public, rate limited)
router.post('/', limiterFor('viewing'), scheduleViewing);

// Get all viewings for the authenticated seller (private)
router.get('/seller', protect, getSellerViewings);

// Update viewing status - approve/reject/complete (private)
router.patch('/:viewingId/status', protect, updateViewingStatus);

export default router;
