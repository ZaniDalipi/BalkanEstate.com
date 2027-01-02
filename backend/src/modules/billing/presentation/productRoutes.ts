import express from 'express';
import { protect } from '../../../middleware/auth';
import { requirePermission } from '../../../middleware/requirePermission';
import { createProduct, deleteProduct, listAllProductsAdmin, setProductStatus, setProductVisibility, updateProduct } from './productAdminController';
import { getProduct, listProducts } from './productController';

const router = express.Router();

router.get('/', listProducts);

router.get('/admin/all', protect, requirePermission('billing.manage'), listAllProductsAdmin);

router.post('/admin', protect, requirePermission('billing.manage'), createProduct);

router.put('/admin/:id', protect, requirePermission('billing.manage'), updateProduct);

router.delete('/admin/:id', protect, requirePermission('billing.manage'), deleteProduct);

router.patch('/admin/:id/visibility', protect, requirePermission('billing.manage'), setProductVisibility);

router.patch('/admin/:id/status', protect, requirePermission('billing.manage'), setProductStatus);

router.get('/:id', getProduct);

export default router;
