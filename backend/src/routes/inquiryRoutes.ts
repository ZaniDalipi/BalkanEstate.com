import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { acceptFile } from '../modules/uploads';
import {
  sendPropertyInquiry,
  sendAgentGeneralInquiry,
  sendAreaSearchInquiry,
  sendContactInquiry,
  uploadAdvertisingImage,
} from '../controllers/inquiryController';
import { decryptPayload } from '../middleware/decryptPayload';

const router = express.Router();


// All inquiry routes are public (no auth required)
// but rate-limited to prevent abuse

// Send inquiry about a specific property
router.post('/property', limiterFor('inquiry'), decryptPayload, sendPropertyInquiry);

// Send general inquiry to an agent
router.post('/agent', limiterFor('inquiry'), decryptPayload, sendAgentGeneralInquiry);

// Send area search inquiry (sent to multiple agents in an area)
router.post('/area-search', limiterFor('inquiry'), decryptPayload, sendAreaSearchInquiry);

// Send contact form inquiry to platform team
router.post('/contact', limiterFor('inquiry'), decryptPayload, sendContactInquiry);

// Upload an advertising creative (attached to an advertising contact request)
router.post('/advertising-image', limiterFor('inquiry'), acceptFile('photo', 'image'), uploadAdvertisingImage);

export default router;
