import express from 'express';
import { createSubscription, verifySubscription } from './storeController';
import {
  activateTestProSubscription,
  syncProSubscription,
} from './purchaseController';
import { cancelSubscription, restoreSubscription, requestMoreListings } from './subscriptionController';
import {
  getUserSubscriptions,
  getCurrentSubscription,
  getSubscriptionById,
  getSubscriptionEvents,
  getSubscriptionPayments,
  getExpiryCheck,
} from './subscriptionReadController';
import { protect } from '../../../middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Subscription management
router.post('/', createSubscription);
router.get('/', getUserSubscriptions);
router.get('/current', getCurrentSubscription); // Must be before /:id to avoid conflict
router.get('/expiry-check', getExpiryCheck); // Lightweight expiry status check for frontend modals
router.post('/activate-test-pro', activateTestProSubscription); // Development only - must be before /:id
router.post('/sync-pro', syncProSubscription); // Sync user.proSubscription with active Subscription
router.post('/request-more-listings', requestMoreListings); // User request for more listings via email

router.get('/:id', getSubscriptionById);
router.post('/:id/cancel', cancelSubscription);
router.post('/:id/restore', restoreSubscription);
router.post('/:id/verify', verifySubscription);

// Subscription details
router.get('/:id/events', getSubscriptionEvents);
router.get('/:id/payments', getSubscriptionPayments);

export default router;
