import express from 'express';
import { acceptFile } from '../modules/uploads';
import {
  getBusinessListings,
  getBusinessCategories,
  getBusinessListing,
  createBusinessListing,
  updateBusinessListing,
  deleteBusinessListing,
  uploadBusinessLogo,
  uploadBusinessBanner,
  getMyBusinessListings,
} from '../controllers/businessListingController';
import { protect } from '../middleware/auth';

const router = express.Router();


// Public routes
router.get('/', getBusinessListings);
router.get('/categories', getBusinessCategories);

// Protected routes (must come before /:id to avoid conflicts)
router.get('/my-listings', protect, getMyBusinessListings);
router.post('/', protect, createBusinessListing);

// Parameterized routes
router.get('/:id', getBusinessListing);
router.put('/:id', protect, updateBusinessListing);
router.delete('/:id', protect, deleteBusinessListing);
router.post('/:id/upload-logo', protect, acceptFile('photo', 'logo'), uploadBusinessLogo);
router.post('/:id/upload-banner', protect, acceptFile('photo', 'banner'), uploadBusinessBanner);

export default router;
