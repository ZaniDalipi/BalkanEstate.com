import express from 'express';
import { protect } from '../../../middleware/auth';
import { limiterFor } from '../../../infrastructure/rateLimiting';
import { listApprovedTestimonials, submitTestimonial } from './testimonialController';

const router = express.Router();

router.get('/', listApprovedTestimonials);

router.post('/', protect, limiterFor('write'), submitTestimonial);

export default router;
