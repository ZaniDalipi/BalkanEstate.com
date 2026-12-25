import express from 'express';
import { acceptFile } from '../modules/uploads';
import {
  uploadLicense,
  getLicense,
  deleteLicense,
  submitLicense,
  getFormatHint,
} from '../controllers/licenseController';
import { protect } from '../middleware/auth';

const router = express.Router();


// License routes - Optional upload, no verification needed
router.post('/upload', protect, acceptFile('document', 'document'), uploadLicense);
router.post('/submit', protect, submitLicense);
router.get('/format-hint/:countryCode', getFormatHint);
router.get('/', protect, getLicense);
router.delete('/', protect, deleteLicense);

export default router;
