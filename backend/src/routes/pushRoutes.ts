import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import {
  getVapidPublicKey,
  subscribe,
  unsubscribe,
  getStatus,
} from '../controllers/pushSubscriptionController';
import { protect } from '../middleware/auth';

const router = express.Router();

// Public: get VAPID key for browser push subscription
router.get('/vapid-public-key', limiterFor('pushKey'), getVapidPublicKey);

// Protected routes (rate-limited to prevent subscription spam)
router.post('/subscribe', protect, limiterFor('pushSubscribe'), subscribe);
router.post('/unsubscribe', protect, limiterFor('pushSubscribe'), unsubscribe);
router.get('/status', protect, getStatus);

export default router;
