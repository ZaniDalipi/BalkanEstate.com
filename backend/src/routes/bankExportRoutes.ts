import express from 'express';
import { requireConfirmedChange } from '../modules/identity';
import { requirePermission } from '../shared/authorization';
import {
  createExport,
  getExports,
  getExport,
  downloadExport,
} from '../controllers/bankExportController';
import { protect } from '../middleware/auth';

const router = express.Router();

// All routes require authentication (admin check is done in controller)
router.use(protect);
router.use(requirePermission('data.export'));

router.post('/', requireConfirmedChange, createExport);
router.get('/', getExports);
router.get('/:batchId', getExport);
router.get('/:batchId/download', downloadExport);

export default router;
