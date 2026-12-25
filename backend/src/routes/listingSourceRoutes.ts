import { requireConfirmedChange } from '../modules/identity';
import { requirePermission } from '../shared/authorization';
import express from 'express';
import { protect } from '../middleware/auth';
import { checkAdminAddress, checkAdminRole, logAdminAction } from '../middleware/adminAuth';
import {
  list,
  get,
  create,
  update,
  remove,
  runNow,
  preview,
  confirmImport,
  stats,
} from '../controllers/listingSourceController';

const router = express.Router();

// All listing-source endpoints are admin-only.
router.use(checkAdminAddress);
router.use(protect);
router.use(checkAdminRole);

router.get('/', requirePermission('feeds.read'), logAdminAction('LIST_LISTING_SOURCES'), list);
router.get('/:id', requirePermission('feeds.read'), logAdminAction('VIEW_LISTING_SOURCE'), get);
router.post('/', requirePermission('feeds.manage'), requireConfirmedChange, logAdminAction('CREATE_LISTING_SOURCE'), create);
router.put('/:id', requirePermission('feeds.manage'), requireConfirmedChange, logAdminAction('UPDATE_LISTING_SOURCE'), update);
router.delete('/:id', requirePermission('feeds.manage'), requireConfirmedChange, logAdminAction('DELETE_LISTING_SOURCE'), remove);

router.post('/:id/run', requirePermission('feeds.manage'), requireConfirmedChange, logAdminAction('RUN_LISTING_SOURCE'), runNow);
router.post('/:id/preview', requirePermission('feeds.manage'), logAdminAction('PREVIEW_LISTING_SOURCE'), preview);
router.post('/:id/confirm-import', requirePermission('feeds.manage'), requireConfirmedChange, logAdminAction('CONFIRM_LISTING_SOURCE_IMPORT'), confirmImport);
router.get('/:id/stats', requirePermission('feeds.read'), logAdminAction('LISTING_SOURCE_STATS'), stats);

export default router;
