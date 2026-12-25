import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { getTravelRoute } from '../controllers/routingController';

const router = express.Router();

// Public: visitors need not sign in to see how far a business is.
router.get('/route', limiterFor('routing'), getTravelRoute);

export default router;
