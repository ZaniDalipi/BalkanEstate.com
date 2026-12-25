import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import {
  getPublicAdBanners,
  trackAdBannerImpression,
  trackAdBannerClick,
} from '../controllers/adBannerController';

const router = express.Router();

// Public — visitors fetch active banners and report impressions/clicks.
router.get('/', getPublicAdBanners);
router.post('/:id/impression', limiterFor('tracking'), trackAdBannerImpression);
router.post('/:id/click', limiterFor('tracking'), trackAdBannerClick);

export default router;
