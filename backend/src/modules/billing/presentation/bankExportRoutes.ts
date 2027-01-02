import express from 'express';
import { requirePermission } from '../../../middleware/requirePermission';
import {
  createExport,
  getExports,
  getExport,
  downloadExport,
} from './bankExportController';
import { protect } from '../../../middleware/auth';

const router = express.Router();

// All routes require authentication (admin check is done in controller)
router.use(protect);
router.use(requirePermission('data.export'));

router.post('/', createExport);
router.get('/', getExports);
router.get('/:batchId', getExport);
router.get('/:batchId/download', downloadExport);

export default router;
