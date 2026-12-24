import express from 'express';
import { protect } from '../../../middleware/auth';
import { listApprovedTestimonials, submitTestimonial } from './testimonialController';

const router = express.Router();

router.get('/', listApprovedTestimonials);

router.post('/', protect, submitTestimonial);

export default router;
